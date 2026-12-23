/* Small browser-only registry. Widgets register in window.RLW.widgets (here or in local files loaded before DOMContentLoaded). */
(() => {
  'use strict';
  const RLW=window.RLW=window.RLW||{};
  const widgets=RLW.widgets=RLW.widgets||{};
  Object.assign(widgets,{
    'wheel-travel': root=>{
      root.classList.add('rlw-widget');
      root.innerHTML='<strong>Wheel travel demonstration</strong><label>Wheel diameter (inches)<br><input type="number" min="0.1" max="12" step="0.05" value="3.25" data-diameter></label><label>Wheel revolutions<br><input type="number" min="0" max="100" step="0.25" value="1" data-revolutions></label><output aria-live="polite"></output><small>Ideal travel; assumes no wheel slip.</small>';
      const d=root.querySelector('[data-diameter]'),r=root.querySelector('[data-revolutions]'),out=root.querySelector('output');
      function update(){out.textContent=d.checkValidity()&&r.checkValidity()&&d.value!==''&&r.value!==''?`Distance: ${(Math.PI*Number(d.value)*Number(r.value)).toFixed(2)} inches`:'Enter valid values to calculate distance.';}
      root.addEventListener('input',update);update();
    }
  });
  function init(){document.querySelectorAll('[data-widget]').forEach(root=>{const build=widgets[root.dataset.widget];if(build&&!root.dataset.initialized){build(root);root.dataset.initialized='true';}});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
