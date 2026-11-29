const VERT = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(log || 'shader compile failed');
  }
  return shader;
}

export function createContext(canvas) {
  canvas.width = 1920;
  canvas.height = 1080;
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('WebGL2 is required');
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  return { gl, canvas, buffer, programs: new Map() };
}

export function programFor(session, key, fragment) {
  const cached = session.programs.get(key);
  if (cached) return cached;
  const { gl } = session;
  const program = gl.createProgram();
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, 'aPos');
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || 'link failed');
  }
  const locations = {
    resolution: gl.getUniformLocation(program, 'uResolution'),
    time: gl.getUniformLocation(program, 'uTime'),
    speed: gl.getUniformLocation(program, 'uSpeed'),
    hue: gl.getUniformLocation(program, 'uHue'),
    density: gl.getUniformLocation(program, 'uDensity'),
    glow: gl.getUniformLocation(program, 'uGlow'),
    scale: gl.getUniformLocation(program, 'uScale'),
  };
  const record = { program, locations };
  session.programs.set(key, record);
  return record;
}

export function draw(session, key, fragment, time, look) {
  const { gl } = session;
  const { program, locations } = programFor(session, key, fragment);
  gl.viewport(0, 0, 1920, 1080);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, session.buffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(locations.resolution, 1920, 1080);
  gl.uniform1f(locations.time, time);
  gl.uniform1f(locations.speed, look.speed);
  gl.uniform1f(locations.hue, look.hue);
  gl.uniform1f(locations.density, look.density);
  gl.uniform1f(locations.glow, look.glow);
  gl.uniform1f(locations.scale, look.scale);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
