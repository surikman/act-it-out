// The mime: a thick-line figure with motion marks, drawn as inline SVG.
(function(){
"use strict";
var POSES = {
  wave:  {head:[104,46], limbs:["M100 84 L98 128","M100 86 L66 100 L54 70","M100 86 L136 74 L150 40","M98 128 L78 156 L72 188","M98 128 L122 154 L126 188"],
          marks:["M164 26 L176 14","M170 44 L186 42","M150 18 L152 4"]},
  think: {head:[100,48], limbs:["M100 86 L100 130","M100 88 L68 106 L92 122","M100 88 L134 108 L116 76","M100 130 L84 158 L84 188","M100 130 L118 158 L120 188"],
          marks:["M140 30 L150 20","M148 46 L162 42","M130 16 L132 4"]},
  dance: {head:[112,44], limbs:["M106 82 L94 126","M106 84 L72 78 L52 48","M106 84 L142 92 L158 62","M94 126 L58 136 L46 168","M94 126 L124 148 L112 188"],
          marks:["M38 34 L28 22","M32 52 L16 50","M170 46 L182 36","M174 64 L190 66","M30 184 L18 192"]},
  jump:  {head:[100,40], limbs:["M100 78 L100 118","M100 80 L64 62 L50 26","M100 80 L136 62 L150 26","M100 118 L66 126 L54 158","M100 118 L134 126 L146 158"],
          marks:["M100 160 L100 186","M76 170 L72 190","M124 170 L128 190","M34 22 L22 12","M166 22 L178 12"]},
  shrug: {head:[100,48], limbs:["M100 86 L100 130","M100 88 L70 108 L46 88","M100 88 L130 108 L154 88","M100 130 L82 158 L80 188","M100 130 L118 158 L120 188"],
          marks:["M34 72 L26 60","M166 72 L174 60"]}
};
globalThis.figureSVG = function(pose){
  var f = POSES[pose] || POSES.wave;
  var limbs = f.limbs.map(function(d){ return '<path d="'+d+'"/>'; }).join("");
  return '<svg class="fig fig-'+pose+'" viewBox="0 0 200 200" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    '<g class="fig-marks" stroke-width="7">' + f.marks.map(function(d){ return '<path d="'+d+'"/>'; }).join("") + '</g>' +
    '<g class="fig-body"><g class="fig-line" stroke-width="30">'+limbs+'</g>' +
    '<circle class="fig-line" cx="'+f.head[0]+'" cy="'+f.head[1]+'" r="21" stroke-width="12"/>' +
    '<g class="fig-fill" stroke-width="18">'+limbs+'</g>' +
    '<circle class="fig-head" cx="'+f.head[0]+'" cy="'+f.head[1]+'" r="21"/></g></g></svg>';
};
})();
