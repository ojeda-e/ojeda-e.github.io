const toChannels = (hex) => [0, 2, 4].map((start) => parseInt(hex.slice(start, start + 2), 16));

function colormap(stops) {
  const colors = stops.split(" ").map(toChannels);
  return (fraction) => {
    const position = Math.min(Math.max(fraction, 0), 1) * (colors.length - 1);
    const index = Math.min(Math.floor(position), colors.length - 2);
    const [low, high] = [colors[index], colors[index + 1]];
    return `rgb(${low.map((channel, k) => Math.round(channel + (position - index) * (high[k] - channel))).join(" ")})`;
  };
}

export const YlGnBuReversed = colormap("081d58 253494 225ea8 1d91c0 41b6c4 7fcdbb c7e9b4 edf8b1 ffffd9");
export const bwr = colormap("0000ff ffffff ff0000");
export const PiYGReversed = colormap("276419 4d9221 7fbc41 b8e186 e6f5d0 f7f7f7 fde0ef f1b6da de77ae c51b7d 8e0152");
