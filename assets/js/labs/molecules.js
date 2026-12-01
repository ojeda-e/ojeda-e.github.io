const PIXEL_RATIO = 2;
const DEPTH_RANGE = 400;

const CAMERA = `
uniform vec4 uRotation;
uniform vec2 uHalfSize;
uniform float uMiddle;

vec3 rotate(vec3 point) {
  float cosA = uRotation.x, sinA = uRotation.y, cosE = uRotation.z, sinE = uRotation.w;
  float along = point.x * sinA + point.y * cosA;
  return vec3(point.x * cosA - point.y * sinA, point.z * cosE + along * sinE, point.z * sinE - along * cosE);
}

vec4 project(vec3 point) {
  return vec4(point.xy / uHalfSize, -point.z / ${DEPTH_RANGE}.0, 1.0);
}
`;

const SHADING = `
uniform vec3 uBackground;
uniform float uFade;

const vec3 LIGHT = normalize(vec3(-0.35, 0.65, 0.7));

vec3 shade(vec3 color, vec3 normal, float depth) {
  vec3 lit = color * (0.88 + 0.14 * max(dot(normal, LIGHT), 0.0));
  float fog = 0.8 * smoothstep(10.0, -190.0, depth);
  return mix(lit, uBackground, max(fog, uFade));
}
`;

const SPHERE_VERTEX = `#version 300 es
in vec2 aCorner;
in vec3 aCentre;
in vec3 aColor;
uniform float uRadius;
out vec2 vCorner;
out vec3 vColor;
out float vDepth;
${CAMERA}
void main() {
  vec3 centre = rotate(aCentre - vec3(0.0, 0.0, uMiddle));
  vCorner = aCorner;
  vColor = aColor;
  vDepth = centre.z;
  gl_Position = project(centre + vec3(aCorner * uRadius, 0.0));
}`;

const SPHERE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vCorner;
in vec3 vColor;
in float vDepth;
uniform float uRadius;
uniform float uDotRadius;
out vec4 outColor;
${SHADING}
const float OUTLINE_DARKNESS = 0.3;
const vec3 DOT_COLOR = vec3(0.1);

void main() {
  float distance = length(vCorner);
  float coverage = clamp((1.0 - distance) / fwidth(distance) + 0.5, 0.0, 1.0);
  if (coverage == 0.0) discard;
  vec3 normal = vec3(vCorner, sqrt(max(1.0 - distance * distance, 0.0)));
  float depth = vDepth + normal.z * uRadius;
  gl_FragDepth = 0.5 - 0.5 * depth / ${DEPTH_RANGE}.0;
  float outline = smoothstep(0.76, 0.86, distance);
  vec3 color = vColor * (1.0 - OUTLINE_DARKNESS * outline);
  float dotEdge = fwidth(distance);
  float dot = uDotRadius > 0.0 ? 1.0 - smoothstep(-dotEdge, dotEdge, distance - uDotRadius / uRadius) : 0.0;
  outColor = vec4(shade(mix(color, DOT_COLOR, dot), normal, depth), coverage);
}`;

const SURFACE_VERTEX = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
in vec3 aColor;
out vec3 vNormal;
out vec3 vColor;
out float vDepth;
${CAMERA}
void main() {
  vec3 position = rotate(aPosition - vec3(0.0, 0.0, uMiddle));
  vNormal = rotate(aNormal);
  vColor = aColor;
  vDepth = position.z;
  gl_Position = project(position);
}`;

const SURFACE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vColor;
in float vDepth;
out vec4 outColor;
${SHADING}
void main() {
  vec3 normal = normalize(vNormal);
  outColor = vec4(shade(vColor, normal.z < 0.0 ? -normal : normal, vDepth), 1.0);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function createProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return {
    program,
    attribute: (name) => gl.getAttribLocation(program, name),
    uniform: (name) => gl.getUniformLocation(program, name),
  };
}

export function createRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
  if (!gl) return null;

  const sphereProgram = createProgram(gl, SPHERE_VERTEX, SPHERE_FRAGMENT);
  const surfaceProgram = createProgram(gl, SURFACE_VERTEX, SURFACE_FRAGMENT);
  gl.enable(gl.DEPTH_TEST);

  const bindAttribute = (location, values, size, divisor = 0) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(location, divisor);
  };

  const spheres = ({ centres, colors, radius, dotRadius = 0 }) => {
    const { program, attribute, uniform } = sphereProgram;
    const layout = gl.createVertexArray();
    gl.bindVertexArray(layout);
    bindAttribute(attribute("aCorner"), [-1, -1, 1, -1, -1, 1, 1, 1], 2);
    bindAttribute(attribute("aCentre"), centres, 3, 1);
    bindAttribute(attribute("aColor"), colors, 3, 1);
    const draw = () => {
      gl.uniform1f(uniform("uRadius"), radius);
      gl.uniform1f(uniform("uDotRadius"), dotRadius);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, centres.length / 3);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    };
    return { program, uniform, layout, draw };
  };

  const surface = ({ positions, normals, colors, triangles }) => {
    const { program, attribute, uniform } = surfaceProgram;
    const layout = gl.createVertexArray();
    gl.bindVertexArray(layout);
    bindAttribute(attribute("aPosition"), positions, 3);
    bindAttribute(attribute("aNormal"), normals, 3);
    bindAttribute(attribute("aColor"), colors, 3);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
    const draw = () => gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
    return { program, uniform, layout, draw };
  };

  const render = ({ azimuth, elevation, extent, background, shapes }) => {
    canvas.width = canvas.clientWidth * PIXEL_RATIO;
    canvas.height = canvas.clientHeight * PIXEL_RATIO;
    const aspect = canvas.width / canvas.height;
    const halfHeight = Math.max(extent.across / aspect, extent.up * Math.cos(elevation) + extent.across * Math.sin(elevation));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...background, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    shapes.forEach(({ shape, fade = 0, isOnTop = false }) => {
      if (isOnTop) gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shape.program);
      gl.bindVertexArray(shape.layout);
      gl.uniform4f(shape.uniform("uRotation"), Math.cos(azimuth), Math.sin(azimuth), Math.cos(elevation), Math.sin(elevation));
      gl.uniform2f(shape.uniform("uHalfSize"), halfHeight * aspect, halfHeight);
      gl.uniform1f(shape.uniform("uMiddle"), extent.middle);
      gl.uniform3f(shape.uniform("uBackground"), ...background);
      gl.uniform1f(shape.uniform("uFade"), fade);
      shape.draw();
    });
  };

  return { spheres, surface, render };
}
