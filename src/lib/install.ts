interface Prompt extends Event {prompt:()=>Promise<void>}
export let installPrompt:Prompt|undefined
export function register(){
  if(import.meta.env.PROD&&'serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Offline fallback unavailable',err))
  }
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();installPrompt=event as Prompt;window.dispatchEvent(new Event('installready'))
  })
  window.addEventListener('appinstalled',()=>{installPrompt=undefined})
}
export async function promptInstall(){
  const event=installPrompt
  installPrompt=undefined
  await event?.prompt()
}
