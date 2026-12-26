// Check header dimensions before the browser allocates a full decoded frame.
export function safeImage(buffer,type){
 const d=new DataView(buffer)
 const byte=i=>d.getUint8(i)
 const fits=(w,h)=>w>0&&h>0&&w<=16384&&h<=16384&&w*h<=16000000
 try{
 if(type==='image/png')return d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a&&d.getUint32(12)===0x49484452&&fits(d.getUint32(16),d.getUint32(20))
 if(type==='image/webp'&&d.getUint32(0)===0x52494646&&d.getUint32(8)===0x57454250){
 const kind=d.getUint32(12)
 const le24=i=>d.getUint16(i,true)+byte(i+2)*65536
 if(kind===0x56503858)return fits(le24(24)+1,le24(27)+1)
 if(kind===0x5650384c&&byte(20)===47){const bits=d.getUint32(21,true);return fits((bits&16383)+1,((bits>>>14)&16383)+1)}
 return kind===0x56503820&&fits(d.getUint16(26,true)&16383,d.getUint16(28,true)&16383)
 }
 if(type==='image/jpeg'&&d.getUint16(0)===0xffd8){
 let i=2
 while(i<d.byteLength&&byte(i++)===255){
 while(byte(i)===255)i++
 const marker=byte(i++)
 if(marker===0xda||marker===0xd9)break
 const n=d.getUint16(i)
 if(n<2||i+n>d.byteLength)break
 if(marker>=192&&marker<=207&&![196,200,204].includes(marker))return n>=8&&fits(d.getUint16(i+5),d.getUint16(i+3))
 i+=n
 }
 }
 }catch{return false}
 return false
}
