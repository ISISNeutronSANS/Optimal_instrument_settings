import { INSTRUMENT_PRESETS, calculateBeamline } from './calculator.mjs';

const form = document.querySelector('[data-form]');
const presetSelect = document.querySelector('[data-preset]');
const notes = document.querySelector('[data-preset-notes]');
const errorBox = document.querySelector('[data-error]');
const output = {
  samplePenumbra: document.querySelector('[data-output="sample-penumbra"]'),
  sampleUmbra: document.querySelector('[data-output="sample-umbra"]'),
  sampleFill: document.querySelector('[data-output="sample-fill"]'),
  sourceView: document.querySelector('[data-output="source-view"]'),
  sourceViewRms: document.querySelector('[data-output="source-view-rms"]'),
  fluxProxy: document.querySelector('[data-output="flux-proxy"]'),
  detectorPenumbra: document.querySelector('[data-output="detector-penumbra"]'),
  detectorUmbra: document.querySelector('[data-output="detector-umbra"]'),
  detectorAngular: document.querySelector('[data-output="detector-angular"]'),
  detectorAngularRms: document.querySelector('[data-output="detector-angular-rms"]'),
  detectorSizeAngle: document.querySelector('[data-output="detector-size-angle"]'),
};
const beamlineProfileCaption = document.querySelector('[data-profile-caption="beamline"]');
const beamlinePlot = document.querySelector('[data-profile="beamline"]');

function formatNumber(value, digits = 3) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—';
}

function formatMilliradians(value) {
  return `${formatNumber(value * 1000, 2)} mrad`;
}

function applyPreset(name) {
  const preset = INSTRUMENT_PRESETS[name];
  if (!preset) {
    return;
  }

  presetSelect.value = name;
  Object.entries(preset).forEach(([key, value]) => {
    if (key === 'name' || key === 'notes') {
      return;
    }
    const field = form.elements.namedItem(key);
    if (field) {
      field.value = value;
    }
  });
  notes.textContent = preset.notes;
}

function readForm() {
  return Object.fromEntries(new FormData(form).entries());
}

function createSvgNode(tag) {
  return document.createElementNS('http://www.w3.org/2000/svg', tag);
}

function drawBeamline(svg, geometry) {
  svg.innerHTML = '';
  const width = 860;
  const height = 260;
  const paddingX = 44;
  const paddingY = 24;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

  if (!geometry || !geometry.components?.length) {
    return;
  }

  const zMin = geometry.sourceZ;
  const zMax = geometry.detectorZ;
  const zRange = Math.max(zMax - zMin, 1);

  const rayXValues = [];
  const allRays = [...(geometry.detectorRays?.penumbra || []), ...(geometry.detectorRays?.umbra || [])];
  for (const ray of allRays) {
    for (const component of geometry.components) {
      rayXValues.push(ray.x0 + ray.m * (component.z - geometry.sourceZ));
    }
  }

  const maxHalfWidth = Math.max(
    ...geometry.components.map((component) => Math.abs(component.halfWidth)),
    ...rayXValues.map((x) => Math.abs(x)),
    1,
  );
  const yScale = (height - paddingY * 2) / (maxHalfWidth * 2 * 1.1);

  const scaleZ = (z) => paddingX + ((z - zMin) / zRange) * (width - paddingX * 2);
  const scaleX = (x) => height / 2 - x * yScale;

  const midline = createSvgNode('line');
  midline.setAttribute('x1', paddingX);
  midline.setAttribute('x2', width - paddingX);
  midline.setAttribute('y1', height / 2);
  midline.setAttribute('y2', height / 2);
  midline.setAttribute('class', 'beamline-axis');
  svg.append(midline);

  const componentGroup = createSvgNode('g');
  componentGroup.setAttribute('class', 'beamline-components');

  for (const component of geometry.components) {
    const xPos = scaleZ(component.z);
    const yTop = scaleX(component.halfWidth);
    const yBottom = scaleX(-component.halfWidth);

    const aperture = createSvgNode('line');
    aperture.setAttribute('x1', xPos);
    aperture.setAttribute('x2', xPos);
    aperture.setAttribute('y1', yTop);
    aperture.setAttribute('y2', yBottom);
    aperture.setAttribute('class', `beamline-component beamline-${component.kind}`);
    componentGroup.append(aperture);

    const label = createSvgNode('text');
    label.setAttribute('x', xPos);
    label.setAttribute('y', yTop - 6);
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('class', 'beamline-label');
    label.textContent = component.name;
    componentGroup.append(label);
  }

  svg.append(componentGroup);

  const raysGroup = createSvgNode('g');
  raysGroup.setAttribute('class', 'beamline-rays');

  function appendRay(ray, className) {
    const line = createSvgNode('line');
    line.setAttribute('x1', scaleZ(geometry.sourceZ));
    line.setAttribute('x2', scaleZ(geometry.detectorZ));
    line.setAttribute('y1', scaleX(ray.x0));
    line.setAttribute('y2', scaleX(ray.x0 + ray.m * (geometry.detectorZ - geometry.sourceZ)));
    line.setAttribute('class', className);
    raysGroup.append(line);
  }

  for (const ray of geometry.detectorRays?.penumbra || []) {
    appendRay(ray, 'beam-ray beam-ray-penumbra');
  }

  for (const ray of geometry.detectorRays?.umbra || []) {
    appendRay(ray, 'beam-ray beam-ray-umbra');
  }

  svg.append(raysGroup);
}

function clearOutputs() {
  Object.values(output).forEach((node) => {
    node.textContent = '—';
  });
  beamlineProfileCaption.textContent = 'No valid beamline geometry.';
  beamlinePlot.innerHTML = '';
}

function updateOutputs(result) {
  errorBox.hidden = true;
  output.samplePenumbra.textContent = `${formatNumber(result.sample.penumbraWidth, 2)} mm`;
  output.sampleUmbra.textContent = `${formatNumber(result.sample.umbraWidth, 2)} mm`;
  output.sampleFill.textContent = `${formatNumber(result.sample.sampleIlluminationFraction * 100, 1)} %`;
  output.sourceView.textContent = formatMilliradians(result.sample.angularView);
  output.sourceViewRms.textContent = formatMilliradians(result.sample.rmsAngularView);
  output.fluxProxy.textContent = `${formatNumber(result.sample.fluxProxy * 1000, 2)} mm·mrad`;
  output.detectorPenumbra.textContent = `${formatNumber(result.detector.penumbraWidth, 2)} mm`;
  output.detectorUmbra.textContent = `${formatNumber(result.detector.umbraWidth, 2)} mm`;
  output.detectorAngular.textContent = formatMilliradians(result.detector.fullAngularWidth);
  output.detectorAngularRms.textContent = formatMilliradians(result.detector.rmsAngularWidth);
  output.detectorSizeAngle.textContent = formatMilliradians(result.detector.beamAngularWidthFromSize);

  beamlineProfileCaption.textContent = result.geometry.detectorRays.hasUmbra
    ? 'Colored rays mark detector penumbra limits (orange) and umbra limits (green).'
    : 'Colored rays mark detector penumbra limits (orange). Umbra has collapsed for this geometry.';

  drawBeamline(beamlinePlot, result.geometry);
}

function render() {
  const values = readForm();
  const result = calculateBeamline(values);

  if (!result.ok) {
    errorBox.hidden = false;
    errorBox.textContent = result.error;
    clearOutputs();
    return;
  }

  updateOutputs(result);
}

presetSelect.innerHTML = Object.keys(INSTRUMENT_PRESETS)
  .map((name) => `<option value="${name}">${name}</option>`)
  .join('');

presetSelect.addEventListener('change', (event) => {
  applyPreset(event.target.value);
  render();
});

form.addEventListener('input', render);
form.addEventListener('submit', (event) => event.preventDefault());

applyPreset('LARMOR');
render();
