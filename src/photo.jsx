import {useRef,useState,useLayoutEffect} from 'preact/hooks'
import {ImagePlus,Undo2,X} from 'lucide-preact'

export function Attachment({canvas,fail,ready}){
  const [source,setSource]=useState(null)
  const [masks,setMasks]=useState([])
  const [busy,setBusy]=useState(false)
  const file=useRef()
  const origin=useRef()
  const draw=(blocks)=>{
    const ctx=canvas.current.getContext('2d')
    ctx.fillStyle='#fff'
    ctx.fillRect(0,0,source.width,source.height)
    ctx.drawImage(source,0,0)
    ctx.fillStyle='#1c1e21'
    for(const {x,y,w,h} of blocks)ctx.fillRect(x,y,w,h)
  }
  useLayoutEffect(()=>{
    if(source)draw(masks)
  },[source,masks])
  async function pick(e){
    const file=e.currentTarget.files[0]
    e.currentTarget.value=''
    if(!file)return
    fail('')
    if(!['image/png','image/jpeg','image/webp'].includes(file.type))return fail('仅支持 JPG、PNG 或 WebP。')
    if(file.size>10*1024*1024)return fail('请选择 10 MB 以内的图片。')
    setBusy(true)
    ready(false)
    try{
      const bmp=await createImageBitmap(file)
      const scale=Math.min(1,1280/Math.max(bmp.width,bmp.height))
      const blank=document.createElement('canvas')
      blank.width=Math.max(1,Math.round(bmp.width*scale))
      blank.height=Math.max(1,Math.round(bmp.height*scale))
      blank.getContext('2d').drawImage(bmp,0,0,blank.width,blank.height)
      bmp.close()
      setSource(blank)
      setMasks([])
    }catch{fail('无法读取这张图片，试试其他 JPG 或 PNG 图片。')}
    finally{setBusy(false);ready(true)}
  }
  function point(e){
    const rect=canvas.current.getBoundingClientRect()
    return {x:(e.clientX-rect.left)*source.width/rect.width,y:(e.clientY-rect.top)*source.height/rect.height}
  }
  function down(e){
    if(!e.isPrimary)return
    canvas.current.setPointerCapture(e.pointerId)
    origin.current=point(e)
  }
  function move(e){
    if(!origin.current||!e.isPrimary)return
    const {x,y}=origin.current,end=point(e)
    const blocks=[...masks,{x,y,w:end.x-x,h:end.y-y}]
    draw(blocks)
    if(e.type==='pointerup'){
      setMasks(blocks)
      origin.current=null
    }
  }
  return <div class="attachment">
    <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={pick}/>
    {!source?<button type="button" disabled={busy} class="text-btn" onClick={()=>file.current.click()}><ImagePlus size={19}/>{busy?'正在处理…':'添加图片'}</button>:
    <>
      <div class="canvas-box"><canvas ref={canvas} width={source.width} height={source.height}
        onPointerDown={down} onPointerMove={move} onPointerUp={move}
        onPointerCancel={()=>{origin.current=null;draw(masks)}} aria-label="拖动绘制遮挡区域"/></div>
      <div class="mask-actions">
        <span>拖动遮挡人脸、工牌或单号</span>
        <button type="button" disabled={!masks.length} onClick={()=>setMasks(masks.slice(0,-1))}><Undo2 size={15}/>撤销遮挡</button>
        <button type="button" aria-label="移除图片" onClick={()=>{setSource(null);setMasks([])}}><X size={16}/>移除</button>
      </div>
    </>}
  </div>
}
