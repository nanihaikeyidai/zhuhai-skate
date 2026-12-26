// Report failures that happen during module evaluation (e.g. misconfigured
// static hosting or an incomplete ZIP) before game.js can install its handlers.
const status=document.getElementById('phase'),fatal=document.getElementById('fatal');
status.textContent='读取路线和地形';
import('./game.js').catch(e=>{
  fatal.hidden=false;
  fatal.textContent='载入失败。请用本机启动器或网站链接打开，确认浏览器已更新，路线、地形和程序文件已完整解压。 '+String(e.message||e);
  console.error(e);
});
