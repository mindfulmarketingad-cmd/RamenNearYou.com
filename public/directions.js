(function () {
  function isAppleTouchDevice() {
    var ua = navigator.userAgent || ''
    if (/iPad|iPhone|iPod/.test(ua)) return true
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  }

  function isMobileDirectionsDevice() {
    if (isAppleTouchDevice()) return true
    return /Android|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '')
  }

  function destination(el) {
    var lat = el.getAttribute('data-lat')
    var lng = el.getAttribute('data-lng')
    if (lat && lng && isFinite(Number(lat)) && isFinite(Number(lng))) {
      return lat + ',' + lng
    }
    return (el.getAttribute('data-address') || '').trim()
  }

  function apply(el) {
    if (!el || !el.hasAttribute('data-directions')) return
    if (isMobileDirectionsDevice()) {
      el.removeAttribute('target')
    }
    if (!isAppleTouchDevice()) return
    var daddr = destination(el)
    if (!daddr) return
    var url = 'https://maps.apple.com/?daddr=' + encodeURIComponent(daddr)
    var name = (el.getAttribute('data-name') || '').trim()
    if (name) url += '&q=' + encodeURIComponent(name)
    el.setAttribute('href', url)
  }

  function scan(root) {
    if (!root) return
    if (root.matches && root.matches('a[data-directions]')) apply(root)
    if (!root.querySelectorAll) return
    var links = root.querySelectorAll('a[data-directions]')
    for (var i = 0; i < links.length; i++) apply(links[i])
  }

  scan(document)
  if (typeof MutationObserver === 'function') {
    new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var nodes = records[i].addedNodes
        for (var j = 0; j < nodes.length; j++) {
          if (nodes[j].nodeType === 1) scan(nodes[j])
        }
      }
    }).observe(document.documentElement, { childList: true, subtree: true })
  }
})()
