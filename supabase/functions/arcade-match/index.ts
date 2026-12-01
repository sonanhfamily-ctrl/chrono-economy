import {initial, matchGames, transition} from "../../../arcade/match-rules.mjs";

const headers={"Content-Type":"application/json","Access-Control-Allow-Origin":"*",
 "Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type",
 "Access-Control-Allow-Methods":"POST, OPTIONS"};
const response=(data: unknown,status=200)=>new Response(JSON.stringify(data),{headers,status});
const url=Deno.env.get("SUPABASE_URL")!;
const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

class MatchError extends Error {
 constructor(message: string, readonly status=400){super(message)}
}

async function rpc(name: string, payload: object, auth: string, key: string){
 const r=await fetch(url+"/rest/v1/rpc/"+name,{method:"POST",headers:{
  "Content-Type":"application/json",apikey:key,Authorization:auth},body:JSON.stringify(payload)});
 const data=await r.json();
 if(r.ok)return data;
 if(data.code==="AUTH_REQUIRED"||data.message==="AUTH_REQUIRED")throw new MatchError("Phiên đăng nhập đã hết hạn.",401);
 if(data.code==="P0001")throw new MatchError(data.message);
 throw Error("RPC unavailable");
}

Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return response({error:"Chỉ hỗ trợ POST."},405);
 const auth=req.headers.get("Authorization")||"";
 if(!auth.startsWith("Bearer "))return response({error:"Hãy đăng nhập."},401);
 try{
  const raw=await req.text();
  if(raw.length>1200)return response({error:"Dữ liệu quá dài."},413);
  let body;
  try{body=JSON.parse(raw)}catch{throw new MatchError("Dữ liệu không hợp lệ.")}
  // V3.14 sends the command directly. Its requests stay usable during rollout.
  const wrapped=body?.action==="request";
  const request=wrapped?body.request:crypto.randomUUID();
  const {action,code,game,seats,version,move}=(wrapped?body.command:body)??{};
  if(typeof request!=="string"||request.length!==36||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(request))throw new MatchError("Mã thao tác không hợp lệ.");
  if(!["create","join","move","close"].includes(action))throw new MatchError("Thao tác không hợp lệ.");
  if((action==="create"||action==="join")&&!matchGames.includes(game))throw new MatchError("Chọn môn cờ hợp lệ.");
  if(action==="create"&&(![2,3,4].includes(seats)||(game!=="race"&&seats!==2)))throw new MatchError("Chọn số người hợp lệ.");
  if(action!=="create"&&(typeof code!=="string"||!/^[0-9A-F]{10}$/.test(code)))throw new MatchError("Mã bàn không hợp lệ.");
  const turnAction=action==="move"||action==="close";
  if(turnAction&&(!Number.isInteger(version)||version<0||version>2147483647))throw new MatchError("Phiên bản lượt không hợp lệ.");
  if(action==="move"&&(!move||typeof move!=="object"||Array.isArray(move)))throw new MatchError("Thiếu nước đi.");

  const identity=await fetch(url+"/auth/v1/user",{headers:{apikey:anon,Authorization:auth}});
  if(identity.status===401||identity.status===403)return response({error:"Phiên đăng nhập đã hết hạn."},401);
  if(!identity.ok)throw Error("Auth unavailable");
  const user=await identity.json();
  if(!user.id||user.is_anonymous||!user.email_confirmed_at)return response({error:"Hãy xác minh tài khoản."},403);

  const payload=action==="create"?{action,game,seats}:action==="join"?{action,game,code}:
   action==="move"?{action,code,version,move}:{action,code,version};
  const apply=(commit: boolean,state: object|null=null)=>rpc("ce38_match_request",{
   p_uid:user.id,p_request:request,p_payload:payload,p_apply:commit,p_state:state
  },"Bearer "+service,service);

  let state: object|null=null;
  if(action==="create")state=initial(game,seats);
  if(turnAction){
   const previous=await apply(false);
   if(previous)return response(previous);
   const current=await rpc("ce38_match_state",{p_code:code},auth,anon);
   if(!current||current.expired||current.version!==version||current.state.winner!==null){
    // A concurrent copy may have committed between the receipt and room reads.
    const committed=await apply(false);
    if(committed)return response(committed);
    throw new MatchError("Bàn đã đổi trạng thái. Hãy đồng bộ và thử lại.",409);
   }
   if(action==="move"){
    if(current.joined!==current.seats||current.seat!==current.state.turn)throw new MatchError("Chưa đến lượt bạn.",409);
    let random=0;
    if(current.game==="race"&&move.kind==="roll"){
     const draw=new Uint8Array(1);
     do{crypto.getRandomValues(draw)}while(draw[0]>=252);
     random=draw[0]%6+1;
    }
    try{state=transition(current.game,current.state,move,random)}catch(error){
     if(error instanceof Error&&error.message==="Nước đi không hợp lệ.")throw new MatchError(error.message);
     throw error;
    }
   }else state={...current.state,winner:current.seats===2&&current.joined===2?1-current.seat:-1};
  }
  return response(await apply(true,state));
 }catch(error){
  if(error instanceof MatchError)return response({error:error.message},error.status);
  return response({error:"Máy chủ bàn chơi chưa phản hồi. Hãy thử gửi lại."},503);
 }
});
