function czLoading() {
    const targetImageUrl = (typeof slice !== "undefined" && slice)
        ? "data/suolve/" + slice + ".png"
        : "data/suolve/b1e6fdea-0ebc-49a0-b19c-5a5de7794313.png"; 

    document.documentElement.style.setProperty('--ldcz_bg-image', `url('${targetImageUrl}')`);

    const ldcz_slice = document.querySelector('.ldcz_slice-base');
    ldcz_slice.style.backgroundImage = `url('${targetImageUrl}')`;

    const ldcz_cols = 10, ldcz_rows = 10;
    const ldcz_sliceW = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ldcz_slice-w'));
    const ldcz_sliceH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ldcz_slice-h'));
    const ldcz_gap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ldcz_gap'));
    const ldcz_chipSize = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ldcz_chip-size'));
    const ldcz_tileW = ldcz_sliceW / ldcz_cols;
    const ldcz_tileH = ldcz_sliceH / ldcz_rows;
    const ldcz_container = document.getElementById('ldcz_tilesLayer');
    const ldcz_fragment = document.createDocumentFragment();
    const ldcz_chipCenterX = ldcz_sliceW + ldcz_gap + ldcz_chipSize / 2;
    const ldcz_chipCenterY = ldcz_sliceH / 2;

    for (let ldcz_row = 0; ldcz_row < ldcz_rows; ldcz_row++) {
        for (let ldcz_col = 0; ldcz_col < ldcz_cols; ldcz_col++) {
            const ldcz_tile = document.createElement('div');
            ldcz_tile.className = 'ldcz_tile';
            const ldcz_left = ldcz_col * ldcz_tileW;
            const ldcz_top = ldcz_row * ldcz_tileH;

            ldcz_tile.style.left = `${ldcz_left}px`;
            ldcz_tile.style.top = `${ldcz_top}px`;
            ldcz_tile.style.backgroundPosition = `-${ldcz_left}px -${ldcz_top}px`;
            ldcz_tile.style.backgroundSize = `${ldcz_sliceW}px ${ldcz_sliceH}px`;
            ldcz_tile.style.backgroundImage = `url('${targetImageUrl}')`;

            const ldcz_endX = ldcz_chipCenterX - ldcz_left;
            const ldcz_endY = ldcz_chipCenterY - ldcz_top;
            const ldcz_driftX1 = (Math.random() * 60 - 30).toFixed(1); 
            const ldcz_driftY1 = (Math.random() * 50 - 25).toFixed(1); 
            const ldcz_driftX2 = (Math.random() * 60 - 30).toFixed(1);
            const ldcz_driftY2 = (Math.random() * 50 - 25).toFixed(1);
            const ldcz_duration = (2.5 + Math.random() * 2.2).toFixed(2);
            const ldcz_delay = (Math.random() * 3.5).toFixed(2);

            ldcz_tile.style.setProperty('--ldcz_end-x', `${ldcz_endX}px`);
            ldcz_tile.style.setProperty('--ldcz_end-y', `${ldcz_endY}px`);
            ldcz_tile.style.setProperty('--ldcz_drift-x1', `${ldcz_driftX1}px`);
            ldcz_tile.style.setProperty('--ldcz_drift-y1', `${ldcz_driftY1}px`);
            ldcz_tile.style.setProperty('--ldcz_drift-x2', `${ldcz_driftX2}px`);
            ldcz_tile.style.setProperty('--ldcz_drift-y2', `${ldcz_driftY2}px`);
            ldcz_tile.style.setProperty('--ldcz_duration', `${ldcz_duration}s`);
            ldcz_tile.style.animationDelay = `${ldcz_delay}s`;

            ldcz_fragment.appendChild(ldcz_tile);
        }
    }
    ldcz_container.appendChild(ldcz_fragment);
}

if (document.readyState === 'complete' || document.readyState === 'interactive') {
    czLoading();
} else {
    document.addEventListener('DOMContentLoaded', czLoading);
}

function startProgressTo56() {
  const bar = document.querySelector('.ldcz_progress-bar-fill');
  if (!bar) return;

  bar.style.transition = 'none';
  bar.style.width = '0%';
  
  void bar.offsetWidth;

  bar.style.transition = 'width 4s cubic-bezier(0.4, 0, 0.2, 1)';
  bar.style.width = '83.33%';
}

function finishProgressTo66() {
  const bar = document.querySelector('.ldcz_progress-bar-fill');
  if (!bar) return;

  bar.style.transition = 'width 1.8s cubic-bezier(0.4, 0, 0.2, 1)';
  bar.style.width = '100%';
}