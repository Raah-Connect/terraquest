const loc = window.location + '';
if (!loc.includes('/apps/terraquest/')) {
  window.location.replace(loc.replace('/apps/terraquest', '/apps/terraquest/'));
}
