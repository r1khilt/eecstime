// A view through the entry jamb. Project the blue runner, opposite doors
// and strip lights onto the aperture, so opening the door reveals a hall
// without extending the selectable footprint or obstructing the top view.
export function buildHall({ THREE, spec, mats }) {
  const { DOOR, ROOM } = spec;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      carpet: { value: mats.carpet.map },
      paint: { value: mats.wall.map },
      veneer: { value: mats.doorLeaf.map },
    },
    vertexShader: /* glsl */`
      varying vec3 direction;
      varying vec2 entry;
      void main() {
        direction = (modelMatrix*vec4(position,1.)).xyz - cameraPosition;
        entry = vec2(position.x,position.y+${(DOOR.h / 2).toFixed(4)});
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D carpet, paint, veneer;
      varying vec3 direction;
      varying vec2 entry;
      void main() {
        vec2 ray = vec2(-direction.z,direction.y)/max(.001,-direction.x);
        vec2 wall = entry + ray*1.73;
        vec3 color;
        if (wall.y<0. || wall.y>2.47) {
          bool floorHit = wall.y<0.;
          float x = ((floorHit ? 0. : 2.47)-entry.y)/ray.y;
          float z = entry.x + ray.x*x;
          if (floorHit) {
            color = texture2D(carpet,vec2(x,z)).rgb * .68;
          } else {
            color = vec3(.37,.35,.31);
            if (abs(x-.48)<.075 && abs(mod(z+1.,2.6)-1.3)<.83) color *= 10.;
          }
          color *= .64+.36*smoothstep(0.,.27,min(x,1.73-x));
        } else {
          float z = mod(wall.x + 1.47, 4.15)-2.075;
          float y = wall.y;
          color = texture2D(paint,wall).rgb * vec3(.7,.63,.53);
          if (y<.11) color = vec3(.03);
          if (abs(z)<.53 && y<2.12) {
            color = vec3(.029,.031,.04);
            if (abs(z)<.453 && y<2.03) {
              color = texture2D(veneer,vec2(y,z)).rgb * vec3(.34,.25,.22);
              float latch = length(vec2(y-1.,z-.36));
              if (latch<.04) color = vec3(.045+.34*smoothstep(.025,.036,latch));
            }
          } else if(abs(z-.66)<.083 && abs(y-1.47)<.044) color = vec3(.032,.059,.118);
          color *= .59+.55*smoothstep(.08,1.95,y);
        }
        gl_FragColor = vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.w, DOOR.h), material);
  portal.rotation.y = Math.PI / 2;
  portal.position.set(-ROOM.wallT - 0.001, DOOR.h / 2, DOOR.z0 + DOOR.w / 2);
  return new THREE.Group().add(portal);
}
