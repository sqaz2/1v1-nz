// Both public sport routes use the same menu, input surfaces and HUD.
export function mount(){
  document.body.insertAdjacentHTML("afterbegin", `<main id="stage">
  <div id="art"></div>
  <canvas id="slope" aria-label="Apex Tour course" hidden></canvas>
  <header id="top">
    <a class="brand" href="/" aria-label="Open 1v1.nz arcade"><img src="peak.svg" alt="">1V1.NZ</a>
    <div class="tools">
      <a href="/frostline/classic/" id="classic" title="Original six-course game">Classic</a>
      <button data-do="guide" data-icon="help" title="How to ride" aria-label="How to ride"></button>
      <button id="sound" data-do="sound" data-icon="sound" title="Sound" aria-label="Sound"></button>
      <button id="full" data-do="full" data-icon="full" title="Full screen" aria-label="Full screen"></button>
    </div>
  </header>
  <section id="home" aria-label="Main menu">
    <div id="homeMain">
      <h1><img src="title.svg" alt="Frostline"><span class="edition"><i></i>APEX TOUR<i></i></span></h1>
      <div class="sports" aria-label="Choose sport"></div>
      <nav>
        <button class="btn primary" data-do="start"><span data-icon="play"></span>Drop in<b class="speedmarks"></b></button>
        <div class="pair races">
          <button class="btn versus" data-do="duel"><span data-icon="duel"></span>1v1 duel</button>
          <button class="btn versus" data-do="daily"><span id="dailyIcon" data-icon="daily"></span>Daily rival</button>
        </div>
        <div class="pair circuit">
          <button class="btn" data-do="courses"><span data-icon="map"></span>Courses<span id="taskCount"></span></button>
          <button class="btn" data-do="hub" id="hubLink"><span data-icon="flag"></span>Breakwater</button>
        </div>
        <div class="pair">
          <button class="btn freeride" data-do="free"><span data-icon="infinity"></span>Free ride</button>
          <button class="btn" data-do="locker"><span data-icon="hanger"></span>Locker</button>
        </div>
      </nav>
    </div>
    <footer id="homeFoot"><button id="trail" data-do="courses"><span data-icon="flag"></span><span><small>Selected course</small><strong id="trailName"></strong></span></button>
    <button class="earned" data-do="courses" aria-label="Tour medals"><span data-icon="medal"></span><b id="total"></b><small>Medals</small></button></footer>
  </section>
  <section id="courses" class="subpage" hidden>
    <div class="subwrap">
      <div class="subhead"><h2>Course select</h2><small id="tourStatus"></small></div>
      <div class="sports" aria-label="Choose sport"></div>
      <div id="cards"></div>
      <div class="brief"><div><h3 id="briefTitle"></h3><p id="tip"></p></div><div id="goals"></div></div>
      <div id="targets"></div>
      <div class="row"><button class="btn subtle" data-do="home">Back</button><button class="btn freeride" data-do="free" hidden>Free ride</button><button id="ghost" data-do="ghost"></button><button class="btn primary" data-do="start"><span data-icon="play"></span>Drop in<b class="speedmarks"></b></button></div>
    </div>
  </section>
  <section id="locker" class="subpage" hidden>
    <div class="subwrap">
      <h2>Locker</h2>
      <div class="equipment">
        <canvas id="model" aria-label="Rotating preview of rider outfit"></canvas>
        <div><div id="crew" class="sports" hidden><button data-do="rider" data-id="0">Mack</button><button data-do="rider" data-id="1">Jules</button></div><small>Rider kit</small><h3 id="kit"></h3><div id="rack"></div><p id="kitReq"></p></div>
      </div>
      <div class="row"><button class="btn subtle" data-do="home">Back</button><button id="equip" class="btn primary" data-do="equip">Equip</button></div>
    </div>
  </section>
  <section id="race" aria-label="Run" hidden>
    <div class="overhead">
      <div id="metric"><small id="discipline"></small><b id="stat"></b><small id="time"></small></div>
      <div class="progress"><div id="course"></div><div id="distance"><span id="progress"></span></div><small id="remaining"></small></div>
      <button class="iconbtn" data-do="pause" aria-label="Pause" data-icon="pause"></button>
    </div>
    <div id="tracker" hidden><b></b><span></span></div>
    <div id="split" hidden></div>
    <div id="chain" hidden><b></b><i></i></div>
    <div id="balance" hidden>
      <svg viewBox="0 0 180 38" aria-hidden="true">
        <path d="M10 10 Q90 45 170 10" class="base"/>
        <path d="M10 10 Q90 45 170 10" class="track"/>
        <path d="M70 26 Q90 29 110 26" class="safe"/>
        <path d="M90 18v5" class="zero"/>
        <circle id="needle" cx="90" cy="27.5" r="5"/>
      </svg><small></small>
    </div>
    <div id="shout" aria-live="polite"></div>
    <div id="feed"><b id="event"></b><small id="extra"></small></div>
    <div id="quote" dir="auto"></div>
    <div id="air" hidden><small id="airtext"></small><div><i></i></div></div>
    <div class="instruments"><div class="velocity"><strong id="velocity"></strong> <small>km/h</small></div>
      <div class="tank"><span data-icon="bolt"></span><div><i id="fuel"></i></div></div></div>
    <div id="coach"></div>
    <div id="hints" hidden>
      <div><b>Drag to steer</b><span>Hold low to balance</span></div>
      <div><b>Tap to jump</b><span>Tap in air for a trick</span></div>
    </div>
    <div id="keyboard"></div>
    <button id="popKey" type="button" hidden>
      <svg viewBox="0 0 38 26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 13V3m-6 6 6-6 6 6M3 20q3 3 7 2l18-4q4-1 6-5"/>
      </svg><span id="popLabel">Jump</span>
    </button>
    <div id="zones" hidden><div>Drag to steer<small>Up boosts · Down brakes</small></div><div>Flip</div><div>Grab</div><div>Jump</div></div>
  </section>
  <section id="modal" hidden>
    <div id="box" role="dialog" aria-modal="true" aria-labelledby="dialogTitle"></div>
  </section>
  <div id="notice" role="status"></div>
</main>
`)
}
