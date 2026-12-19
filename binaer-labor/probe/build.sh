set -e
cd "$(dirname "$0")"
npx esbuild main.js --bundle --minify --format=iife --outfile=bundle.js --log-level=warning
npx esbuild rest.js --bundle --minify --format=iife --outfile=bundle_rest.js --log-level=warning
python3 - <<'PY'
def inl(t, b, out):
    b = open(b).read().replace('</script', '<\\/script')
    open(out, 'w').write(open(t).read().replace('/*BUNDLE*/', b))
inl('template.html', 'bundle.js', 'look_probe.html')
inl('template_misch.html', 'bundle.js', 'look_probe_misch.html')
inl('template_rest.html', 'bundle_rest.js', 'probe_restverfahren.html')
PY
