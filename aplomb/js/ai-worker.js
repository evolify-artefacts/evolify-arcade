/* APLOMB — l'ordi réfléchit ici, à part, pour que les animations restent fluides. */
importScripts('engine.js', 'ai.js');
self.onmessage = e => { const { id, job } = e.data, A = self.APLOMB; let r = null; try { r = A.ai.choose(A.engine.replay(A.engine.normalize(job.rules), job.starter, job.seed, job.log), job.level); } catch (x) { } self.postMessage({ id, r }); };
self.postMessage('ok');
