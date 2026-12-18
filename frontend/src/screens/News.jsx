import { useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { trn, newsDate, newsShort, NEWS_CUT } from '../i18n/news.js';
import { safeHttpsUrl, safeImageUrl } from '../lib/safeUrl.js';

function openLink(value) {
  const url = safeHttpsUrl(value);
  if (!url) return;
  try {
    WebApp.openLink(url);
  } catch (e) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

function Post({ post }) {
  const [open, setOpen] = useState(false);
  const [imgOk, setImgOk] = useState(true);
  const body = (post.body || '').trim();
  const long = body.length > NEWS_CUT;
  const shown = long && !open ? newsShort(body) : body;
  const imageUrl = safeImageUrl(post.image_url);
  const linkUrl = safeHttpsUrl(post.link_url);

  return (
    <article className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      {imageUrl && imgOk && (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgOk(false)}
          className="max-h-64 w-full bg-gray-100 object-cover"
        />
      )}
      <div className="p-4">
        <h3 className="break-words text-base font-semibold text-gray-900">{post.title}</h3>
        {post.published_at && (
          <div className="mt-0.5 text-xs text-gray-500">{newsDate(post.published_at)}</div>
        )}
        {shown && (
          <p className="mt-2 whitespace-pre-line break-words text-sm text-gray-700">{shown}</p>
        )}
        {long && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="mt-1 text-sm font-medium text-blue-600"
          >
            {open ? trn('less') : trn('more')}
          </button>
        )}
        {linkUrl && (
          <button
            type="button"
            onClick={() => openLink(linkUrl)}
            className="mt-3 block w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white"
          >
            {trn('link')}
          </button>
        )}
      </div>
    </article>
  );
}

export default function News({ items, loading, error }) {
  if (loading && !items) {
    return <div className="py-6 text-center text-sm text-gray-500">{trn('loading')}</div>;
  }
  if (error && !items) {
    return <div className="py-6 text-center text-sm text-red-600">{trn('error')}</div>;
  }
  if (!items || items.length === 0) {
    return (
      <div className="py-6 text-center">
        <div className="text-base font-medium text-gray-900">{trn('empty')}</div>
        <div className="mt-1 text-sm text-gray-500">{trn('emptyHint')}</div>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {items.map((p) => (
        <Post key={p.id} post={p} />
      ))}
    </div>
  );
}

// конец файла screens/News.jsx
