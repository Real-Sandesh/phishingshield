import { useState } from 'react'
import { ArrowRight, Flag, UserRound } from 'lucide-react'
import { tr } from '../i18n'
import { demoUser, demoMask } from './machines'

// Only scripted action names cross the channel. No form, autofill or persistence.
export default function PracticeAccount({step,act}){
 const [email,setEmail]=useState('')
 const [id,setId]=useState('')
 const alias=/^[a-z][a-z0-9_-]{1,23}$/i
 const validEmail=/^[a-z][a-z0-9_-]{0,15}(?:\.[a-z0-9_-]{1,15})?(?:@example\.invalid)?$/i.test(email)
 const validId=alias.test(id)
 const demo=step==='filled'
 const ready=demo || (validEmail && validId)
 function submit(){if(ready)act(demo?'submit':'practice')}
 return <>
 {demo?<div className="vm-sample">
 <span>{tr('Demo username')}</span><bdi>{demoUser}</bdi>
 <span>{tr('Demo password')}</span><bdi>{demoMask}</bdi>
 </div>:<div className="vm-fields" onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)submit()}}>
 <label>{tr('Practice email')}
 <input autoComplete="off" autoCapitalize="none" spellCheck={false} value={email} onChange={e=>setEmail(e.target.value.trim())} maxLength={48} placeholder="river@example.invalid" aria-invalid={!!email&&!validEmail} aria-describedby="alias-note" required />
 </label>
 <label>{tr('Practice ID')}
 <input autoComplete="off" autoCapitalize="none" spellCheck={false} value={id} onChange={e=>setId(e.target.value.trim())} maxLength={24} placeholder="learner_01" aria-invalid={!!id&&!validId} aria-describedby="alias-note" required />
 </label>
 <small id="alias-note" aria-live="polite">{tr(email&&!validEmail?'Use a sample name like river or river@example.invalid.':id&&!validId?'Start with a letter. Use 2–24 letters, digits, underscores or dashes.':'Use fictional details only. Email names use @example.invalid. Both fields stay in VM 2.')}</small>
 </div>}
 <div className="sim-choices">
 <button className="primary" disabled={!ready} onClick={submit}>{tr(demo?'Simulate sign-in':'Submit')}<ArrowRight size={16}/></button>
 {!demo&&<button className="secondary" onClick={()=>{setEmail('');setId('');act('fill')}}><UserRound size={16}/>{tr('Use demo account')}</button>}
 </div>
 <button className="inline vm-report" onClick={()=>act('report')}><Flag size={16}/>{tr('Report phishing')}</button>
 </>
}
