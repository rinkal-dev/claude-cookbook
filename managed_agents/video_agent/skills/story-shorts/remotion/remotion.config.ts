import { Config } from "@remotion/cli/config";

// PNG frames keep the encode in standard (limited) range: yuv420p, not yuvj420p.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
