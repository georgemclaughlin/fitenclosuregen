import { strToU8, zipSync } from "fflate";
import type { MeshData } from "../cad/types";
import type { PrintLayout } from "./printLayout";

function modelObject(id: number, name: string, mesh: MeshData) {
  const { positions: p, indices: t } = mesh;
  const xml = [`<object id="${id}" name="${name}" type="model"><mesh><vertices>`];
  for (let i = 0; i < p.length; i += 3) {
    xml.push(`<vertex x="${p[i]}" y="${p[i+1]}" z="${p[i+2]}"/>`);
  }
  xml.push("</vertices><triangles>");
  for (let i = 0; i < t.length; i += 3) {
    xml.push(`<triangle v1="${t[i]}" v2="${t[i+1]}" v3="${t[i+2]}"/>`);
  }
  xml.push("</triangles></mesh></object>");
  return xml.join("");
}

export function encode3mf(layout: PrintLayout, name: string) {
  const title = name.replace(/[^\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return zipSync({
    "[Content_Types].xml": strToU8(`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
    </Types>`),
    "_rels/.rels": strToU8(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Target="/3D/3dmodel.model" Id="rel1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
    </Relationships>`),
    "3D/3dmodel.model": strToU8(`<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
      <metadata name="Title">${title}</metadata>
      <metadata name="Application">DropFit Studio</metadata>
      <resources>${modelObject(1, "Base", layout.base)}${modelObject(2, "Lid", layout.lid)}</resources>
      <build><item objectid="1"/><item objectid="2"/></build>
    </model>`),
  }, { level: 3 });
}
