// アバターのランダム切り替え
// - 画像は全部まとめて読まず、「次に出す 1 枚」だけをアイドル時に先読みする
// - 前回の画像を除いた残りで確率を正規化し直して抽選する
(() => {
  const button = document.getElementById('avatarButton');
  const img = document.getElementById('randomImage');
  if (!button || !img) return;

  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 200));

  let images = [];
  let current = -1;
  let next = -1;

  const pick = (exclude) => {
    let total = 0;
    for (let i = 0; i < images.length; i++) {
      if (i !== exclude) total += images[i].probability;
    }
    let r = Math.random() * total;
    for (let i = 0; i < images.length; i++) {
      if (i === exclude) continue;
      r -= images[i].probability;
      if (r < 0) return i;
    }
    // 浮動小数点の端数対策: 除外以外の最後の要素
    return exclude === images.length - 1 ? images.length - 2 : images.length - 1;
  };

  // 次に出す 1 枚を決めて、ブラウザが暇なときに先読みしておく
  const queueNext = () => {
    next = pick(current);
    const src = images[next].src;
    idle(() => {
      const pre = new Image();
      pre.decoding = 'async';
      pre.src = src;
    });
  };

  const show = () => {
    if (next < 0) return;
    img.src = images[next].src;
    current = next;
    queueNext();
  };

  const press = () => {
    button.classList.remove('is-pressed');
    // reflow してアニメーションを毎回やり直す
    void button.offsetWidth;
    button.classList.add('is-pressed');
  };

  button.addEventListener('click', () => {
    press();
    show();
  });

  button.addEventListener('animationend', () => button.classList.remove('is-pressed'));

  // スペースキー: 入力欄やボタン・リンクにフォーカスがあるときは本来の動作を優先
  document.addEventListener('keydown', (e) => {
    if (e.key !== ' ' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    // anyzap の中 (shadow DOM) のボタンや入力欄は、e.target では見えない
    const t = e.composedPath()[0];
    if (t instanceof HTMLElement && t.closest('input, textarea, select, button, a, [contenteditable]')) return;
    e.preventDefault();
    press();
    show();
  });

  fetch('images.json')
    .then((r) => r.json())
    .then((list) => {
      images = list;
      const initial = img.getAttribute('src');
      current = images.findIndex((x) => x.src === initial);
      queueNext();
    })
    .catch(() => {});
})();
