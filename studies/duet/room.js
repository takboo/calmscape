// One set of controls for the website, the listening studies and offline editions.
export function furnish(main){
  main.insertAdjacentHTML('afterbegin',`
  <div id="stage" role="group" aria-label="归航">
    <canvas id="painting" aria-hidden="true"></canvas>
    <button id="power" aria-description="轻点播放或暂停，按住拿近调音。上下拖调音乐，横拖选曲。" aria-label="收音机播放或暂停" aria-keyshortcuts="Space"></button>
    <button id="sash" role="slider" aria-label="推开木窗" aria-valuemin="0" aria-valuemax="100" aria-valuenow="39" aria-orientation="horizontal"></button>
    <button id="lamp" aria-label="台灯" aria-pressed="true"></button>
    <button id="glass" aria-label="擦开水汽" hidden></button>
    <button id="chime" aria-label="拨动风铃" hidden></button>
    <button id="curtain" aria-label="拢起布帘" aria-pressed="false" hidden></button>
    <button id="ticket" aria-label="拿起船票" hidden></button>
    <button id="puddle" aria-label="轻点站台上的水洼" hidden></button>
    <button id="sign" aria-label="拨一下青岚的木牌" hidden></button>
    <button id="tea" aria-label="拂过杯口的热气" hidden></button>
    <button id="stream" aria-label="轻点溪水" aria-description="按住不动，等鱼游近。或轻敲三次，听听溪水怎么答。越靠上音越高。" hidden></button>
    <button id="flame" role="slider" aria-label="炉火" aria-valuemin="0" aria-valuemax="100" aria-valuenow="49" aria-orientation="vertical" hidden></button>
    <button id="sand" aria-label="在细沙上画一道弧" aria-description="现场演奏时，手指离开沙面，琴会沿着最后一笔走。越靠上音越高。" hidden></button>
    <button id="stone" aria-label="轻点卵石，抚平沙纹" hidden></button>
    <button id="blind" role="slider" aria-label="提起竹帘" aria-valuemin="0" aria-valuemax="100" aria-valuenow="28" aria-orientation="vertical" hidden></button>
    <button id="tassel" aria-label="拉动帘绳" tabindex="-1" hidden></button>
    <button id="reply" aria-label="来处" aria-keyshortcuts="ArrowUp ArrowDown Escape" hidden></button>
    <button id="cards" aria-label="翻到听潮" aria-keyshortcuts="ArrowUp ArrowDown Escape"></button>
    <button id="put" aria-label="放下船票" hidden></button>
    <button id="board" aria-label="轻触票上的站牌，去青岚" hidden></button>
    <button id="tuning" aria-controls="mixer" aria-label="拿近收音机" aria-keyshortcuts="R" aria-expanded="false" aria-haspopup="dialog"></button>
    <button id="stamp" aria-controls="places" aria-label="摊开九张明信片" aria-keyshortcuts="P" aria-expanded="false" aria-haspopup="dialog"></button>
    <button id="pen" aria-controls="mail" aria-label="写给明天的自己" aria-keyshortcuts="M" aria-expanded="false" aria-haspopup="dialog"><canvas aria-hidden="true" width="440" height="216"></canvas></button>
  </div>
  <div id="veil" tabindex="-1" hidden role="dialog" aria-modal="true" aria-label="拿近收音机">
    <div id="mail" hidden>
      <canvas id="paper" width="2000" height="1188" aria-hidden="true"></canvas>
      <canvas id="ink" width="2000" height="1188" aria-hidden="true"></canvas>
      <button id="visit" aria-label="去照片里的地方"></button>
      <button id="seal" aria-label="盖戳，只在此浏览器保存一封信"></button>
      <button id="away" aria-label="放下信" aria-keyshortcuts="Escape"></button>
    </div>
    <div id="mixer" hidden>
      <canvas id="face" width="1440" height="920" aria-hidden="true"></canvas>
      <button id="lower" aria-label="放回收音机" aria-keyshortcuts="Escape"></button>
      <button id="play" aria-label="播放或暂停" aria-pressed="false"></button>
      <button id="swallow" aria-label="现场演奏" aria-pressed="true" aria-keyshortcuts="B" hidden></button>
      <button id="pin" aria-label="恢复随景配乐"></button>
      <input id="frequency" aria-label="选曲并固定" aria-description="左右键选曲，按回车固定正在听的曲子。用恢复键回到随景配乐。" type="range" min="0" max="8" step="1" value="1">
      <input id="music" aria-label="音乐音量" type="range" min="0" max="100" value="82">
      <input id="sea" aria-label="环境音量" type="range" min="0" max="100" value="82">
      <input id="volume" aria-label="总音量" type="range" min="0" max="100" value="82">
      <span id="song" class="read" aria-live="polite"></span><span id="title" hidden></span>
    </div>
    <div id="places" role="group" aria-label="翻到画里的地方" hidden></div>
    <button id="putAway" aria-label="收起明信片" aria-keyshortcuts="Escape" hidden>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16" stroke="currentColor" stroke-linecap="round" stroke-width="1.65"/></svg>
    </button>
  </div>
  <button id="error" aria-live="polite" hidden></button>
  <div id="mailnote" role="status" hidden></div>
`);
  const boat=main.querySelector('#passage');
  if(boat)main.querySelector('#veil').append(boat);
}
