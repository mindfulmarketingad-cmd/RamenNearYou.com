export type DirectionsTarget = {
  lat?: number | null
  lng?: number | null
  address?: string | null
  name?: string | null
}

function finiteCoord(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function hasCoordinates(target: DirectionsTarget): boolean {
  return finiteCoord(target.lat) && finiteCoord(target.lng)
}

export function directionsDestination(target: DirectionsTarget): string {
  if (hasCoordinates(target)) return `${target.lat},${target.lng}`
  return (target.address ?? '').trim()
}

/** Universal Google Maps directions URL. Works without JavaScript and on Android. */
export function googleDirectionsUrl(target: DirectionsTarget): string {
  const destination = directionsDestination(target)
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
}

/** Apple Maps directions URL for iPhone and iPad. */
export function appleMapsDirectionsUrl(target: DirectionsTarget): string {
  const destination = directionsDestination(target)
  const params = new URLSearchParams()
  params.set('daddr', destination)
  const name = target.name?.trim()
  if (name) params.set('q', name)
  return `https://maps.apple.com/?${params.toString()}`
}

export function directionsDataAttrs(target: DirectionsTarget): Record<string, string> {
  const attrs: Record<string, string> = { 'data-directions': '' }
  if (hasCoordinates(target)) {
    attrs['data-lat'] = String(target.lat)
    attrs['data-lng'] = String(target.lng)
  }
  const address = target.address?.trim()
  if (address) attrs['data-address'] = address
  const name = target.name?.trim()
  if (name) attrs['data-name'] = name
  return attrs
}

export function isAppleMapsDevice(nav: {
  userAgent?: string
  platform?: string
  maxTouchPoints?: number
}): boolean {
  const ua = nav.userAgent ?? ''
  if (/iPhone|iPad|iPod/i.test(ua)) return true
  return nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1
}

export function isMobileDirectionsDevice(nav: {
  userAgent?: string
  platform?: string
  maxTouchPoints?: number
}): boolean {
  if (isAppleMapsDevice(nav)) return true
  return /Android/i.test(nav.userAgent ?? '')
}

/** Tiny deferred handoff script. Default href stays Google Maps for no-JS and crawlers. */
export const DIRECTIONS_HANDOFF_SCRIPT = `(function(){
  function apple(){
    var ua=navigator.userAgent||'';
    if(/iPhone|iPad|iPod/i.test(ua))return true;
    return navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  }
  function mobile(){
    return apple()||/Android/i.test(navigator.userAgent||'');
  }
  function dest(a){
    var lat=a.getAttribute('data-lat');
    var lng=a.getAttribute('data-lng');
    var address=a.getAttribute('data-address')||'';
    var name=a.getAttribute('data-name')||'';
    if(lat&&lng)return{lat:lat,lng:lng,address:address,name:name};
    try{
      var u=new URL(a.href,location.href);
      var d=u.searchParams.get('destination')||u.searchParams.get('daddr');
      if(d){
        var p=d.split(',');
        if(p.length>=2&&isFinite(p[0])&&isFinite(p[1]))return{lat:p[0],lng:p[1],address:address,name:name};
        return{address:d,name:name};
      }
    }catch(e){}
    return address?{address:address,name:name}:null;
  }
  function appleUrl(d){
    var daddr=(d.lat&&d.lng)?(d.lat+','+d.lng):d.address;
    if(!daddr)return null;
    var url='https://maps.apple.com/?daddr='+encodeURIComponent(daddr);
    if(d.name)url+='&q='+encodeURIComponent(d.name);
    return url;
  }
  function isDir(a){
    if(!a||a.tagName!=='A')return false;
    if(a.hasAttribute('data-directions'))return true;
    var href=a.getAttribute('href')||'';
    return href.indexOf('google.com/maps/dir')!==-1;
  }
  function apply(a){
    if(!isDir(a))return;
    if(mobile())a.removeAttribute('target');
    else if(!a.getAttribute('target')){
      a.setAttribute('target','_blank');
      a.setAttribute('rel','noopener noreferrer');
    }
    if(!apple())return;
    var d=dest(a);
    if(!d)return;
    var url=appleUrl(d);
    if(url)a.setAttribute('href',url);
  }
  function scan(root){
    (root||document).querySelectorAll('a[data-directions],a[href*="google.com/maps/dir"]').forEach(apply);
  }
  scan(document);
  document.addEventListener('click',function(e){
    var t=e.target;
    var a=t&&t.closest?t.closest('a'):null;
    if(a)apply(a);
  },true);
  if(window.MutationObserver){
    new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var nodes=muts[i].addedNodes;
        for(var j=0;j<nodes.length;j++){
          var n=nodes[j];
          if(n.nodeType!==1)continue;
          if(n.matches&&n.matches('a[data-directions],a[href*="google.com/maps/dir"]'))apply(n);
          if(n.querySelectorAll)scan(n);
        }
      }
    }).observe(document.documentElement,{childList:true,subtree:true});
  }
})();`
