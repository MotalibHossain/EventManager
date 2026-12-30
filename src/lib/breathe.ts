/** Lets the page draw and react in the middle of a long job. A timer would do too, but browsers slow timers down to one a second when the tab is not on screen. */
export const breathe = () => new Promise<void>(done => {
  const c = new MessageChannel();
  c.port1.onmessage = () => { c.port1.close(); done(); };
  c.port2.postMessage(0);
});
