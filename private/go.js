// The private tabs now live in the main page. Old addresses such as /private/#news lead there.
const to = { news: 'news', preparation: 'my-prep', running: 'my-training', update: 'update' };
location.replace(`../#${to[location.hash.slice(1)] || 'today'}`);
