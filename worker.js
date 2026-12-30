// Keep the published archive filenames and the directory pages on one origin.
// With html_handling=none the asset binding only serves exact filenames.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const asset = (pathname) => {
      const target = new URL(url);
      target.pathname = pathname;
      return env.ASSETS.fetch(new Request(target, request));
    };
    const redirect = (pathname) => {
      url.pathname = pathname;
      return Response.redirect(url, 308);
    };

    if (!['GET', 'HEAD'].includes(request.method)) return env.ASSETS.fetch(request);
    const directory = path.replace(/\/index(?:\.html)?$/, '/');
    if (/^\/(en\/)?products(?:\.html|\/)?$/.test(directory)) {
      return redirect(directory.startsWith('/en/') ? '/en/projects/' : '/projects/');
    }
    const archive = /^\/(?:en\/)?(?:article|page|download)\/[^.]+?\/?$/.test(path);
    if (archive) {
      const file = path.replace(/\/$/, '') + '.html';
      const match = await asset(file);
      if (match.ok) return redirect(file);
      return match;
    }
    if (directory !== path) return redirect(directory);
    if (path.endsWith('/')) return asset(path + 'index.html');
    if (!path.split('/').pop().includes('.')) {
      const match = await asset(path + '/index.html');
      if (match.ok) return redirect(path + '/');
    }
    return env.ASSETS.fetch(request);
  },
};
