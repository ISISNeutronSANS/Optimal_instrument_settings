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
const sampleProfileCaption = document.querySelector('[data-profile-caption="sample"]');
const detectorProfileCaption = document.querySelector('[data-profile-caption="detector"]');
const samplePlot = document.querySelector('[data-profile="sample"]');
const detectorPlot = document.querySelector('[data-profile="detector"]');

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

function drawProfile(svg, profile) {
  svg.innerHTML = '';
  const width = 460;
  const height = 180;
  const padding = 18;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

  if (!profile.xs.length || profile.peak <= 0) {
    return;
  }

  const xMin = profile.xs[0];
  const xMax = profile.xs[profile.xs.length - 1];
  const xRange = Math.max(xMax - xMin, 1);

  const points = profile.xs
    .map((x, index) => {
      const px = padding + ((x - xMin) / xRange) * (width - padding * 2);
      const py = height - padding - (profile.intensity[index] / profile.peak) * (height - padding * 2);
      return `${px},${py}`;
    })
    .join(' ');

  const axis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  axis.setAttribute('x1', padding);
  axis.setAttribute('x2', width - padding);
  axis.setAttribute('y1', height - padding);
  axis.setAttribute('y2', height - padding);
  axis.setAttribute('class', 'plot-axis');

  const mid = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  mid.setAttribute('x1', width / 2);
  mid.setAttribute('x2', width / 2);
  mid.setAttribute('y1', padding / 2);
  mid.setAttribute('y2', height - padding);
  mid.setAttribute('class', 'plot-midline');

  const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  polyline.setAttribute('points', points);
  polyline.setAttribute('fill', 'none');
  polyline.setAttribute('class', 'plot-line');

  svg.append(axis, mid, polyline);
}

function clearOutputs() {
  Object.values(output).forEach((node) => {
    node.textContent = '—';
  });
  sampleProfileCaption.textContent = 'No valid sample profile.';
  detectorProfileCaption.textContent = 'No valid detector profile.';
  samplePlot.innerHTML = '';
  detectorPlot.innerHTML = '';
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

  sampleProfileCaption.textContent = `Sample profile: ${formatNumber(result.sample.penumbraWidth, 2)} mm penumbra, ${formatNumber(result.sample.umbraWidth, 2)} mm umbra.`;
  detectorProfileCaption.textContent = `Detector profile: ${formatNumber(result.detector.penumbraWidth, 2)} mm penumbra, ${formatNumber(result.detector.umbraWidth, 2)} mm umbra.`;

  drawProfile(samplePlot, result.sample.profile);
  drawProfile(detectorPlot, result.detector.profile);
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
