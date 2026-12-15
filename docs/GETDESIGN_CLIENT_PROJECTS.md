# GetDesign Pro client projects

Use a licensed GetDesign account for an individual client project. Sign in to the GetDesign MCP server in Codex on your Mac. The local connector uses the existing Codex session. Irie’s hosted app never needs that credential.

## Choose a style

From the app directory, use a design name or search phrase. Choose an unlocked slug from the results. The export command writes a new private file and refuses to overwrite an existing one.

```sh
npm run getdesign:client -- search aerotime
npm run getdesign:client -- export aerotime ~/Downloads/client-design.json
```

These commands use the Codex app server and GetDesign’s read-only search and DTCG export tools. No model turn runs. A design slug identifies a style. The GetDesign website template URL goes in a separate field.

## Prepare a private preview

1. Open Businesses, select the client and choose a GetDesign template. Add the JSON file under Client style. Review the colors and type. The browser reads simple color, font, spacing and corner values in this tab. Reloading the page clears the selection.
2. Save the reviewed business details. Copy the client brief and open the template in a private GetDesign draft. Review the brief before pasting. The current MCP connection has no Canvas editing or site export tool. Check GetDesign’s charges before requesting generation in Canvas.
3. Export the static build with relative paths. Remove the private Mia widget from the hosted copy. Return to the business and choose the ZIP, static folder or single HTML file. The ZIP can have one enclosing folder. The unpacked site must include index.html and fit within 15 MB and 350 files. Irie does not run build scripts from the ZIP.
4. Test the private preview. Replacing a draft closes its old prospect link. Sharing and publishing remain separate actions.

## Irie gallery

The reusable gallery uses original Irie designs. No paid design files or client briefs enter the catalog. See the [GetDesign terms](https://getdesign.md/terms) and [design file license](https://getdesign.md/license) for usage limits.

Run `node scripts/check-starter-designs.mjs` in the app directory to compare the local agent’s two options, verify the selected gallery version, rebuild the source and test seven screen widths. In the editor, Redesign → Autonomous starts with the local comparison. A paid review requires choosing fal and consenting to screenshot sharing.
