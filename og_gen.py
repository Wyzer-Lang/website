#!/usr/bin/env python3

import html
import os
import shutil
import subprocess
import textwrap


W_PATH_1 = "M88.5 32.4629L102.799 64.5393H51.3996L119.803 204.052L176.227 108.596L234.583 204.052L301.441 64.5393H250.814L266.659 32.4629H354L238.834 272.07L176.227 169.271L115.552 272.07L0 32.4629H88.5Z"
W_PATH_2 = "M104.345 124.828L121.349 159.609L176.613 62.2205L231.877 159.609L248.495 124.828L176.613 0L104.345 124.828Z"


def build_og_svg(title, tag="News", date=""):
    safe_tag = html.escape((tag or "Blog").strip().capitalize())
    safe_date = html.escape((date or "").strip())

    wrapped = textwrap.wrap(title.strip() or "Wyzer Blog", width=22)[:3]
    font_size = 56 if len(wrapped) <= 2 else 46
    line_height = 66 if len(wrapped) <= 2 else 54
    start_y = 452 - (len(wrapped) - 1) * line_height

    title_tspans = []
    for idx, line in enumerate(wrapped):
        y = start_y + idx * line_height
        title_tspans.append(
            f'<text x="80" y="{y}" fill="#eef1f6" font-family="DejaVu Sans, Inter, sans-serif" '
            f'font-size="{font_size}" font-weight="700" letter-spacing="-1">{html.escape(line)}</text>'
        )
    title_svg = "\n  ".join(title_tspans)

    last_title_y = start_y + (len(wrapped) - 1) * line_height
    date_svg = ""
    if safe_date:
        date_svg = (
            f'<text x="80" y="{last_title_y + 40}" fill="#6e7785" '
            f'font-family="DejaVu Sans, Inter, sans-serif" font-size="22" font-weight="400">{safe_date}</text>'
        )

    return f'''<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="fadeLeft" x1="720" y1="0" x2="1120" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0d0f14" stop-opacity="1"/>
      <stop offset="100%" stop-color="#0d0f14" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="artClip">
      <rect x="700" y="0" width="500" height="630"/>
    </clipPath>
  </defs>

  <rect width="1200" height="630" fill="#0d0f14"/>

  <g clip-path="url(#artClip)">
    <g transform="translate(810, -40) scale(0.75)" stroke="#3C4CFF" stroke-width="2.2" stroke-opacity="0.32" fill="none">
      <path d="{W_PATH_1}"/>
      <path d="{W_PATH_2}"/>
    </g>
    <g transform="translate(940, 140) scale(0.75)" stroke="#4d6bfe" stroke-width="2.2" stroke-opacity="0.48" fill="#3C4CFF" fill-opacity="0.07">
      <path d="{W_PATH_1}"/>
      <path d="{W_PATH_2}"/>
    </g>
    <g transform="translate(810, 320) scale(0.75)" stroke="#4d6bfe" stroke-width="2.2" stroke-opacity="0.65" fill="#3C4CFF" fill-opacity="0.14">
      <path d="{W_PATH_1}"/>
      <path d="{W_PATH_2}"/>
    </g>
    <g transform="translate(940, 500) scale(0.75)" stroke="#3C4CFF" stroke-width="2.2" stroke-opacity="0.35" fill="none">
      <path d="{W_PATH_1}"/>
      <path d="{W_PATH_2}"/>
    </g>
    <rect x="700" y="0" width="500" height="630" fill="url(#fadeLeft)"/>
  </g>

  <rect x="0" y="0" width="1200" height="5" fill="#3C4CFF"/>

  <g transform="translate(80, 68) scale(0.14)">
    <path d="{W_PATH_1}" fill="#4d6bfe"/>
    <path d="{W_PATH_2}" fill="#4d6bfe"/>
  </g>
  <text x="142" y="95" fill="#eef1f6" font-family="DejaVu Sans, Inter, sans-serif" font-size="27" font-weight="700" letter-spacing="-0.5">wyzer</text>

  <text x="80" y="{start_y - 60}" fill="#8b949e" font-family="DejaVu Sans, Inter, sans-serif" font-size="24" font-weight="500">{safe_tag}</text>
  {title_svg}
  {date_svg}
</svg>
'''


def render_og_png(slug, title, tag, date, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    svg_path = os.path.join(out_dir, f"{slug}.svg")
    png_path = os.path.join(out_dir, f"{slug}.png")
    svg_content = build_og_svg(title, tag, date)
    with open(svg_path, "w", encoding="utf-8") as f:
        f.write(svg_content)

    rsvg = shutil.which("rsvg-convert")
    magick = shutil.which("magick")
    if rsvg:
        subprocess.run([rsvg, "-w", "1200", "-h", "630", svg_path, "-o", png_path], check=True)
        os.remove(svg_path)
    elif magick:
        subprocess.run([magick, "-background", "none", svg_path, "-resize", "1200x630", png_path], check=True)
        os.remove(svg_path)
    return png_path if os.path.isfile(png_path) else svg_path
