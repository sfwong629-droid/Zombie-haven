/* fence study (23 Dec): ARM is 'new' or 'old' (window.ZH_FENCE = 0). The town is left as it is. broke/nopen are not measured here (summ.py wants the fields). */
(() => { if ('ARM' === 'old') window.ZH_FENCE = 0; AP.finale = false; AP.extra = () => ({ broke: 0, nopen: 0, night: 1 }); return 'ARM'; })()
