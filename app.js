const express = require("express");
const multer = require("multer");
const fs = require("fs");

const app = express();

app.use(express.static("public"));
app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));

const upload = multer({
    dest: "uploads/"
});

app.get("/", (req, res) => {
    res.render("leitor-inpi");
});

app.post("/upload", upload.single("pdf"), async (req, res) => {
    try {
        const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
        const palavra = req.body.palavra.toLowerCase();
        const dataBuffer = new Uint8Array(fs.readFileSync(req.file.path));

        console.log("Carregando PDF...");

        const pdf = await pdfjsLib.getDocument({ data: dataBuffer }).promise;

        console.log(`PDF carregado`);
        console.log(`Total de páginas: ${pdf.numPages}`);

        let paginasEncontradas = [];
        let totalOcorrencias = 0;
        const limite = Math.min(pdf.numPages, 500);

        console.log(`Processando ${limite} páginas...`);

        for (let i = 1; i <= limite; i++) {
            console.log(`Página ${i} de ${limite}`);

            const pagina = await pdf.getPage(i);
            const conteudo = await pagina.getTextContent();
            const texto = conteudo.items
                .map(item => item.str)
                .join(" ")
                .toLowerCase();
            const ocorrencias = texto.split(palavra).length - 1;

            if (ocorrencias > 0) {
                paginasEncontradas.push({ pagina: i, ocorrencias });
                totalOcorrencias += ocorrencias;
                console.log(`Encontrado na página ${i}`);
            }
        }

        fs.unlinkSync(req.file.path);

        console.log("Processamento finalizado");

        res.render("resultado-leitor-pdf", {
            palavra,
            total: totalOcorrencias,
            paginas: paginasEncontradas
        });
    } catch (erro) {
        console.log(erro);
        res.send("Erro ao processar PDF");
    }
});

app.listen(3000, () => {
    console.log("Servidor rodando na porta 3000");
});