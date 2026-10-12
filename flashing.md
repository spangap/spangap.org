---
title: Flashing
description: >-
  Put the Spangap reference device on a board from the browser, with no
  toolchain and no install.
---

The Spangap reference device ([`spangap-demo`]({{ site.github_org }}/spangap-demo))
is the platform with nothing on top: the web interface, the CLI, the settings
store, networking and the board's own hardware. It is built for every board
Spangap supports, plus generic images for ESP32-S3 boards it has no straddle for.

## From a browser

Open **[flashmon]({{ '/flashmon/' | relative_url }})** in a Chromium-based
browser (desktop Chrome, Edge, Brave or Opera), plug your board in over USB, and
click through. It detects which board you have and flashes the matching image —
or, for a board it does not know, the generic image that fits the chip's flash
and PSRAM — then drops into a serial monitor.

Reaching a USB device from a page needs a secure context, which this site is.

## By hand, with esptool

Download an image zip from the
[catalogue]({{ '/builds/stable/' | relative_url }}) and unpack it. Inside is a
`demo.esptool` argfile naming every binary and the offset it belongs at, so the
whole flash is one esptool invocation:

```sh
unzip spangap_hw-lilygo-tdeck_<stamp>.zip -d image
cd image
esptool.py --port /dev/ttyACM0 write_flash @demo.esptool
```

## Building it yourself

The same images come out of a workspace — see
[Getting started]({{ '/getting-started/' | relative_url }}), with
`spangap/spangap-demo` in place of `reticulous/reticulous`.
