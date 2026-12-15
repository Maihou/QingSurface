const $=s=>document.querySelector(s), src=n=>'assets/'+n+'.png'
function group(id,items,fn){
const buttons=items.map(([name,key,desc],i)=>{
const b=document.createElement('button')
b.textContent=name
if(id==='steps')b.append(Object.assign(document.createElement('b'),{textContent:desc}))
$('#'+id).append(b)
b.onclick=()=>{buttons.forEach(t=>{t.classList.toggle('on',t===b);t.setAttribute('aria-pressed',t===b)});fn(key,desc)}
return b})
buttons[0].click()
return buttons}
group('steps',[['01　复制资料','clipboard','先复制一段准备引用的文字。'],['02　开始收集','collect','把同一主题下的内容放到一起。'],['03　继续浏览','capsule','收起面板，通过胶囊查看收集状态。'],['04　结束收集','complete','回看本次整理的内容。'],['05　关联日程','linked','把汇报资料放到对应的日程旁。']],k=>$('#collect img').src=src(k))
const tabs=group('tabs',[['日历','calendar','把汇报时间和要用的文件放在一起。'],['随手记','editing','先记思路，再用标题、列表和勾选框理清顺序。'],['下载','quick','从最近下载里找回刚保存的文件。'],['搜索','search','用一个关键词找到文件和相关日程。'],['截图','screenshots','在快捷面板里回看最近的截图。'],['标注','capture-bar','截图时直接添加文字、箭头和标记。'],['窗口组','presets','保存常用窗口组合，下次继续工作。']],(k,d)=>{document.querySelector('#query').hidden=document.querySelector('#results').hidden=k!=='search';$('#tools img').src=src(k);$('figcaption').textContent=d})
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tabs[b.dataset.tool].click();$('#tools').scrollIntoView()})
$('#folder').onclick=e=>e.currentTarget.classList.toggle('fold')
$('#clear').onclick=()=>$('#clear').textContent=$('.desk').classList.toggle('hide')?'恢复桌面':'暂时清空桌面'
$('.desk').ondblclick=e=>{if(e.target===$('.desk'))$('#clear').click()}
$('#sort').onclick=()=>{if($('.desk').classList.contains('hide'))$('#clear').click();$('#sort').textContent=$('.desk').classList.toggle('alt')?'恢复排列':'重新排列'}
group('colors',[['清透','none'],['雾面','grayscale(.7) brightness(1.55)'],['暖瓷','invert(1) sepia(.28)'],['墨色','grayscale(1) brightness(.65)']],k=>$('.scene img').style.filter=k)
$('input').oninput=()=>$('.scene img').style.opacity=$('input').value/100
$('input').oninput()
$('#wall').onclick=()=>$('.scene').style.backgroundImage=$('.scene').style.backgroundImage?'':'url(assets/forest.jpg)'
group('install',[['安装位置','start'],['安装进度','progress50'],['安装完成','done']],k=>$('#wizard').src=src('install-'+k))
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText($('#file').href);$('#copy').textContent='已复制'}catch{prompt('复制下载地址',$('#file').href)}}

const samples=['案例索引.pdf','讲述提纲.docx','课堂讨论记录.txt','课程汇报.pptx']
const dates=['12 月 5 日　课程汇报','12 月 10 日　小组讨论']
const chosen=new Set()
let eventIndex=0
function showPhase(stage){
  const box=$('#demo')
  box.innerHTML='<small>0'+(stage+1)+' / 04　'+['收集','关联','日历','资料'][stage]+'</small><h3>'+['把哪些资料带到汇报里？','把这组资料放到哪一天？','从日程打开刚才的资料',dates[eventIndex]][stage]+'</h3>'
  function action(label,run,active=false){
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=run
    b.classList.toggle('on',active)
    box.append(b)
    return b
  }
  if(stage===0){
    samples.forEach((file,i)=>{
      const item=action(file,()=>{
        if(chosen.has(i))chosen.delete(i)
        else chosen.add(i)
        update()
      })
      function update(){
        item.setAttribute('aria-pressed',chosen.has(i))
        item.textContent=(chosen.has(i)?'✓　':'+　')+file
        if(box.querySelector('.next'))count()
      }
      update()
    })
    const next=action('',()=>showPhase(1),true)
    next.classList.add('next')
    function count(){next.disabled=!chosen.size;next.textContent='结束收集 · '+chosen.size+' 项 →'}
    count()
  }else if(stage===1){
    dates.forEach((date,i)=>action(date+'　关联 ↗',()=>{eventIndex=i;showPhase(2)}))
    action('返回选择',()=>showPhase(0))
  }else if(stage===2){
    action(dates[eventIndex]+'　查看资料 ('+chosen.size+') →',()=>showPhase(3),true)
    action('更换日程',()=>showPhase(1))
  }else{
    for(const i of chosen)box.append(Object.assign(document.createElement('p'),{textContent:'↳　'+samples[i]}))
    action('重新体验',()=>{chosen.clear();showPhase(0)},true)
  }
}
showPhase(0)
$('#query').oninput=()=>{
  const found=[...samples,...dates].filter(s=>s.toLowerCase().includes($('#query').value.trim().toLowerCase()))
  $('#results').textContent=found.join('　·　')||'没有找到，试试“汇报”'
}
$('#query').oninput()
