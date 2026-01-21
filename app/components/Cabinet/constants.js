export const CABINET_STYLES = [
  { label: "Standard Cabinet", value: "Standard" },
  { label: "Corner Cabinet", value: "Corner" },
];

export const STYLE_DIMENSIONS = {
  Standard: [
    { id: 'width', label: 'Width' },
    { id: 'height', label: 'Height' },
    { id: 'depth', label: 'Depth' }
  ],
  Corner: [
    { id: 'leftWidth', label: 'Left Width' },
    { id: 'rightWidth', label: 'Right Width' },
    { id: 'height', label: 'Height' },
    { id: 'leftDepth', label: 'Left Depth' },
    { id: 'rightDepth', label: 'Right Depth' }
  ]
};

export const INITIAL_DIMENSION_VALUES = {};
['width', 'height', 'depth', 'leftWidth', 'rightWidth', 'leftDepth', 'rightDepth'].forEach(key => {
    INITIAL_DIMENSION_VALUES[`${key}_min`] = "100";
    INITIAL_DIMENSION_VALUES[`${key}_default`] = "600";
    INITIAL_DIMENSION_VALUES[`${key}_max`] = "1200";
});