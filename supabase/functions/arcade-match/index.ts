import {initial, matchGames, transition} from "../../../arcade/match-rules.mjs";
const headers={"Content-Type":"application/json","Access-Control-Allow-Origin":"*",
 "Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type",
 "Access-Control-Allow-Methods":"POST, OPTIONS"};
const response=(data: unknown,status=200)=>new Response(JSON.stringify(data),{headers,status});
const url=Deno.env.get("SUPABASE_URL")!;
const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
async function rpc(name: string, payload: object, auth: string, key: string){
 const r=await fetch(url+"/rest/v1/rpc/"+name,{method:"POST",headers:{
  "Content-Type":"application/json",apikey:key,Authorization:auth},body:JSON.stringify(payload)});
 const data=await r.json();
 if(!r.ok)throw Error(r.status>=500?"Máy chủ bàn chơi chưa sẵn sàng.":data.message||"Thao tác không thành công.");
 return data;
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return response({error:"Chỉ hỗ trợ POST."},405);
 const auth=req.headers.get("Authorization")||"";
 if(!auth.startsWith("Bearer "))return response({error:"Hãy đăng nhập."},401);
 try{
  const raw=await req.text();
  if(raw.length>1200)return response({error:"Dữ liệu quá dài."},413);
  const {action,code,game,seats,version,move}=JSON.parse(raw);
  if(!["create","join","move","close"].includes(action))throw Error("Thao tác không hợp lệ.");
  if(action==="create"&&(!matchGames.includes(game)||![2,3,4].includes(seats)||(game!=="race"&&seats!==2)))throw Error("Chọn trò và số người hợp lệ.");
  if(action!=="create"&&(typeof code!=="string"||!/^[0-9A-F]{10}$/.test(code)))throw Error("Mã bàn không hợp lệ.");
  const identity=await fetch(url+"/auth/v1/user",{headers:{apikey:anon,Authorization:auth}});
  if(!identity.ok)return response({error:"Phiên đăng nhập đã hết hạn."},401);
  const user=await identity.json();
  if(!user.id||user.is_anonymous||!user.email_confirmed_at)return response({error:"Hãy xác minh tài khoản."},403);
  let state=null;
  if(action==="create")state=initial(game,seats);
  if(action==="move"||action==="close"){
   const current=await rpc("ce38_match_state",{p_code:code},auth,anon);
   if(!current||current.expired||current.version!==version||current.state.winner!==null)throw Error("Bàn đã đổi trạng thái. Hãy chờ đồng bộ.");
   if(action==="move"){
    if(current.joined!==current.seats||current.seat!==current.state.turn)throw Error("Chưa đến lượt bạn.");
    if(!move||typeof move!=="object")throw Error("Thiếu nước đi.");
    let random=0;
    if(current.game==="race"&&move.kind==="roll"){
     const draw=new Uint8Array(1);
     do{crypto.getRandomValues(draw)}while(draw[0]>=252);
     random=draw[0]%6+1;
    }
    state=transition(current.game,current.state,move,random);
   }else state={...current.state,winner:current.seats===2&&current.joined===2?1-current.seat:-1};
  }
  return response(await rpc("ce38_match_write",{
   p_uid:user.id,p_action:action,p_code:code??null,p_game:game??null,p_seats:seats??null,p_version:version??null,p_state:state
  },"Bearer "+service,service));
 }catch(error){
  return response({error:error instanceof Error?error.message:"Không xử lý được nước đi."},400);
 }
});
