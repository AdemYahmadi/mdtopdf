"use strict";

const core = require("./src/core");
const { nodeAssetLoader } = require("./src/node/assets");

core.setAssetLoader(nodeAssetLoader);

module.exports = { ...core, nodeAssetLoader };
