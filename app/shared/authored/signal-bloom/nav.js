// Vendored from corey470/irie-sites-app at 3c28e3239e9a39907907725ee13af52bdafe4fb7.
export function pageLinks(pages, currentFile) {
    return pages.map((page)=>({
            label: page.navLabel,
            href: page.file,
            current: page.file === currentFile
        }));
}
export function pageLinksHtml(links, esc, className = "") {
    if (links.length < 2) return "";
    return links.map((link)=>{
        const classAttr = className ? ` class="${className}"` : "";
        const current = link.current ? ' aria-current="page"' : "";
        return `<a${classAttr} href="${esc(link.href)}"${current}>${esc(link.label)}</a>`;
    }).join("");
}
