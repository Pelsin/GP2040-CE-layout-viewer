# GP2040-CE Button Layout Viewer

A tool to preview and edit GP2040-CE display layouts.
Handles both the JSON and C++ format for import and export.

## NOTE: This is a work in progress. There may be bugs or incomplete features.

## Usage

Use the layout editor to add, remove, and adjust elements. The preview combines layouts A and B on a 128 × 64 display.

- **C++:** Use Import C++ to paste the `DEFAULT_BOARD_LAYOUT_A` and `DEFAULT_BOARD_LAYOUT_B` definitions from `BoardConfig.h`. Both sides are replaced. Copy the C++ tab back into the board configuration.
- **JSON:** Use Import JSON to paste a single array from the GP2040-CE web configurator and select which side to replace. 

## License

MIT
