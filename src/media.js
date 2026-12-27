export function asset(path){
  return document.getElementById('media:'+path)?.textContent
    ?? new URL('./assets/'+path,document.baseURI).href;
}
