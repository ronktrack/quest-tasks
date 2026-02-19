const pdfParse = require('pdf-parse');
const fs = require('fs-extra');

async function extractText(pdfPath) {
  const dataBuffer = await fs.readFile(pdfPath);

  const pages = [];

  const options = {
    pagerender: (pageData) => {
      return pageData.getTextContent().then((textContent) => {
        const strings = textContent.items.map((item) => item.str);
        pages.push(strings.join(' ').trim());
        return '';
      });
    },
  };

  const data = await pdfParse(dataBuffer, options);

  return {
    totalPages: data.numpages,
    pages,
  };
}

module.exports = { extractText };