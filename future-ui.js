'use strict';
window.CEFuture = (() => {
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const titles={
    career_task:'Thu nhập chuyên môn',home_purchase:'Mua nhà',family_activity:'Sinh hoạt gia đình',
    family_ceremony:'Tổ chức lễ cưới',family_setup:'Thêm thành viên',city_procurement:'Đơn hàng cộng đồng',
    wage:'Tiền lương',start_bonus:'Vốn khởi đầu',deposit:'Gửi tiết kiệm',withdraw:'Rút tiết kiệm',
    borrow:'Khoản vay',repay:'Trả nợ',buy_goods:'Mua hàng',sale:'Bán hàng',transfer:'Chuyển khoản'
  };
  const date=value=>{
    const time=new Date(value);
    return Number.isFinite(time.valueOf())?time.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
  };
  const reason=entry=>Object.hasOwn(titles,entry.reason)?titles[entry.reason]:String(entry.reason||'Giao dịch').replaceAll('_',' ');
  function ledgerMarkup(){
    return '<article class="ce40-ledger"><div class="ce40-page-head"><div><h2>Giao dịch</h2><p>Lịch sử ví và biên nhận trong game</p></div></div>'+
      '<div class="ce40-ledger-filters" aria-label="Lọc giao dịch"><button type="button" data-ledger-filter="all" aria-pressed="true">Tất cả</button>'+
      '<button type="button" data-ledger-filter="in" aria-pressed="false">Tiền vào</button><button type="button" data-ledger-filter="out" aria-pressed="false">Tiền ra</button></div>'+
      '<div data-ledger-rows></div><section data-ledger-detail class="ce40-receipt" hidden></section></article>';
  }
  function setupLedger(root,entries,playerName,money){
    if(!root)return;
    const signed=amount=>(Number(amount)<0?'−':Number(amount)>0?'+':'')+money(Math.abs(Number(amount)||0));
    const rows=root.querySelector('[data-ledger-rows]'),detail=root.querySelector('[data-ledger-detail]');
    const filters=[...root.querySelectorAll('[data-ledger-filter]')];
    let pick=null;
    function paint(filter){
      pick=null;
      detail.hidden=true;
      detail.replaceChildren();
      filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ledgerFilter===filter)));
      const list=entries.map((entry,index)=>({entry,index})).filter(({entry})=>
        filter==='all'||(filter==='in'?Number(entry.delta)>0:Number(entry.delta)<0));
      rows.innerHTML=list.length?'<ul class="ce40-ledger-list">'+list.map(({entry,index})=>{
        const kind=Number(entry.delta)<0?'out':'in';
        return '<li><button type="button" data-ledger-entry="'+index+'" aria-expanded="false"><span class="ce40-transaction-icon '+kind+'" aria-hidden="true">'+(kind==='out'?'↗':'↙')+'</span>'+
          '<span class="ce40-transaction-copy"><b>'+esc(reason(entry))+'</b><small>'+esc(date(entry.created_at))+'</small></span>'+
          '<b class="ce40-amount '+kind+'">'+esc(signed(entry.delta))+'</b></button></li>';
      }).join('')+'</ul>':'<p>Chưa có giao dịch trong mục này.</p>';
    }
    function open(index,node){
      const entry=entries[index];
      if(!entry)return;
      if(pick===node){detail.hidden=true;node.setAttribute('aria-expanded','false');pick=null;return}
      pick?.setAttribute('aria-expanded','false');
      pick=node;
      node.setAttribute('aria-expanded','true');
      const lines=[['Nhân vật',playerName],['Nội dung',reason(entry)],['Thời gian (Việt Nam)',date(entry.created_at)],['Số tiền',signed(entry.delta)]];
      if(entry.id!=null)lines.unshift(['Mã giao dịch',entry.id]);
      detail.innerHTML='<h3 tabindex="-1">Biên nhận giao dịch</h3><dl>'+lines.map(([label,value])=>
        '<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>'+
        '<small>Chrono Economy · CE$ là tiền mô phỏng.</small><div class="ce40-receipt-actions"><button type="button" data-ledger-print>In / Lưu PDF</button>'+
        '<button type="button" data-ledger-close>Đóng</button></div>';
      detail.hidden=false;
      detail.querySelector('h3').focus();
    }
    root.addEventListener('click',event=>{
      const node=event.target.closest('button');
      if(!node)return;
      if(node.hasAttribute('data-ledger-filter'))paint(node.dataset.ledgerFilter);
      if(node.hasAttribute('data-ledger-entry'))open(Number(node.dataset.ledgerEntry),node);
      if(node.hasAttribute('data-ledger-close')){detail.hidden=true;pick?.setAttribute('aria-expanded','false');pick?.focus();pick=null}
      if(node.hasAttribute('data-ledger-print'))printReceipt(detail);
    });
    paint('all');
  }
  function printReceipt(detail){
    const paper=detail.cloneNode(true);
    paper.querySelector('.ce40-receipt-actions').remove();
    paper.className='ce40-print-only';
    document.body.append(paper);
    document.body.classList.add('ce40-printing');
    try{window.print()}finally{
      paper.remove();
      document.body.classList.remove('ce40-printing');
    }
  }
  return {ledgerMarkup,setupLedger};
})();
