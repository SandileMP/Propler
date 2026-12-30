function handler(event) {
  var req = event.request;
  var host = req.headers.host ? req.headers.host.value : '';
  if (host.indexOf('www.') === 0) {
    var qs = '';
    var keys = Object.keys(req.querystring || {});
    if (keys.length > 0) {
      var parts = [];
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var v = req.querystring[k];
        if (v.multiValue) {
          for (var j = 0; j < v.multiValue.length; j++) {
            parts.push(k + '=' + v.multiValue[j].value);
          }
        } else {
          parts.push(v.value ? k + '=' + v.value : k);
        }
      }
      qs = '?' + parts.join('&');
    }
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: 'https://' + host.substring(4) + req.uri + qs } }
    };
  }
  if (host) {
    req.headers['x-forwarded-host'] = { value: host };
  }
  return req;
}
