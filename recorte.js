// Leitura das planilhas do SPO, recorte de escopo dos laudos e validacao.
// Funcoes puras: recebem texto e devolvem objetos, sem tocar em tela, disco ou rede.
// Os criterios e a motivacao do recorte estao em DATA_SOURCES.md.
(function (raiz) {
    const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

    const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

    // O CSV salvo pelo Excel costuma vir em Windows-1252, que quase nunca e UTF-8 valido.
    function decodificar(bytes) {
        try {
            return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        } catch {
            return new TextDecoder('windows-1252').decode(bytes);
        }
    }

    // Na tela do SPO a descricao e o texto SiiS sao duas linhas da mesma celula.
    // Colada no Excel como texto, a tabela se parte ali: data, unidade e preco
    // caem na linha de baixo, com o SiiS na primeira coluna.
    //   100;DESCRICAO;;;            100;DESCRICAO;jan/30;M;9,99
    //   SiiS: ABREV;jan/30;M;9,99   ;SiiS: ABREV
    // Quem cola varias telas em sequencia tambem repete o cabecalho no meio.
    function juntarLinhasPartidas(linhas, cabecalho) {
        const colunaDescricao = cabecalho.findIndex(h => h.toLowerCase() === 'descrição');
        const ehCabecalho = l => cabecalho.every((h, i) => (l[i] ?? '').trim() === h);
        const juntas = [];
        let anterior = null;
        for (const linha of linhas) {
            if (ehCabecalho(linha)) continue;
            if (!/^\s*siis\b/i.test(linha[0])) {
                anterior = [...linha];
                juntas.push(anterior);
                continue;
            }
            const resto = linha.slice(1);
            resto.forEach((valor, i) => {
                const coluna = colunaDescricao + 1 + i;
                if (anterior && !anterior[coluna]?.trim()) anterior[coluna] = valor;
            });
            juntas.push(['', linha[0]]);
            anterior = null;
        }
        return juntas;
    }

    function lerCsv(texto) {
        const linhas = [];
        let campo = '', registro = [], dentroDeAspas = false;
        for (let i = 0; i < texto.length; i++) {
            const c = texto[i];
            if (dentroDeAspas) {
                if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
                else if (c === '"') dentroDeAspas = false;
                else campo += c;
            } else if (c === '"') dentroDeAspas = true;
            else if (c === ';') { registro.push(campo); campo = ''; }
            else if (c === '\n') { registro.push(campo); linhas.push(registro); registro = []; campo = ''; }
            else if (c !== '\r') campo += c;
        }
        if (campo || registro.length) { registro.push(campo); linhas.push(registro); }
        const cabecalho = (linhas.shift() || []).map(h => h.trim());
        return juntarLinhasPartidas(linhas.filter(l => l.some(v => v.trim() !== '')), cabecalho)
            .map(l => Object.fromEntries(cabecalho.map((h, i) => [h, (l[i] ?? '').trim()])));
    }

    // Aceita o CSV do SPO ou os servicos.js e materiais.js antigos, lidos como dados (sem eval).
    function lerLinhas(texto) {
        const limpo = String(texto).replace(/^\uFEFF/, '');
        if (!/^\s*(?:(?:const|let|var)\s+\w+\s*=\s*)?\[/.test(limpo)) return lerCsv(limpo);
        return JSON.parse(limpo.slice(limpo.indexOf('['), limpo.lastIndexOf(']') + 1));
    }

    function precoBr(valor) {
        const n = Number(String(valor).replace(/[R$\s]/g, '').replace(/\./g, '').replace(',', '.'));
        if (!Number.isFinite(n)) return null;
        return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    const valorDe = precoFormatado => Number(precoFormatado.replace(/\./g, '').replace(',', '.'));

    // ─── Criterios de recorte ────────────────────────────────────────────────

    // O terceiro campo indica os grupos com variantes por utilidade, que so
    // entram quando citam agua ou esgoto. Os demais sao servicos civis genericos.
    const GRUPOS_SERVICO = [
        ['reparo de redes e ramais',   /REPARO/,                                     true],
        ['assentamento de redes',      /ASSENTAMENTO/,                               true],
        ['sondagem de redes',          /SONDAGEM/,                                   true],
        ['escavacao de valas',         /ESCAVACAO|VALA SECA|ABERTURA DE VALA/,       false],
        ['pavimento',                  /^LPB|^LRP|PAVIMENT|REPOS DO PAV|CAPA ASFALTICA|CBUQ/, false],
        ['aterro de valas',            /ATERRO/,                                     false],
        ['mobilizacao de equipes',     /MOBILIZ|^EQUIPE|DESLOCAMENTO ENTRE FRENTES/, false],
        ['interferencias',             /INTERFERENCIA/,                              false],
        ['lastro',                     /^LASTRO/,                                    false],
        ['escoramento',                /^ESCORAMENTO/,                               false],
        ['transporte / bota-fora',     /^TRANSPORTE|BOTA.FORA/,                      false],
        ['remocao / demolicao',        /^REMOCAO|DEMOLICAO/,                         false]
    ];

    // A classe pode vir no meio da descricao: "... C/ LPB DO LEITO (C) - AGUA".
    const classeDe = descricao => (norm(descricao).match(/\(([ABCD])\)/) || [])[1] ?? null;
    const servicoNoEscopo = r => GRUPOS_SERVICO.some(([, re, filtra]) =>
        re.test(norm(r.desc)) && (!filtra || /AGUA|ESGOTO/.test(norm(r.desc))));
    const servicoClasseA = r => [null, 'A'].includes(classeDe(r.desc));

    // Familia, e nao palavra-chave: EL tambem tem curva, luva e tampao, de eletroduto.
    const CV_RELEVANTE = /^TUBO|POCO DE VISITA|^POCO|TAMPAO|TAMPA DE|^ANEL|ARGAMASSA|^CONCRETO/;
    const materialNoEscopo = r => r.cod.startsWith('HM') ||
        (r.cod.startsWith('CV') && CV_RELEVANTE.test(norm(r.desc)));

    // ─── Montagem ────────────────────────────────────────────────────────────

    const TIPOS = {
        servicos: {
            nome: 'serviços',
            colunas: { cod: ['Núm. do Preço', 'ITEM'], desc: ['Descrição'], unid: ['Unid. Med.', 'UNID'], preco: ['Preço'] },
            ehSiis: linha => !linha.cod,
            noEscopo: servicoNoEscopo,
            classeCerta: servicoClasseA,
            campos: { cod: 'ITEM', desc: 'DESCRIÇÃO', unid: 'UNID', preco: 'PREÇO' },
            montar: r => ({ 'ITEM': Number(r.cod), 'DESCRIÇÃO': r.desc, 'DATA I0': r.data, 'UNID': r.unid, 'PREÇO': r.preco })
        },
        materiais: {
            nome: 'materiais',
            colunas: { cod: ['Código'], desc: ['Descrição'], unid: ['Unid. Med.'], preco: ['Preço'] },
            ehSiis: linha => !linha.cod || /siis/i.test(linha.desc),
            noEscopo: materialNoEscopo,
            classeCerta: () => true,
            campos: { cod: 'Código', desc: 'Descrição', unid: 'Unid. Med.', preco: 'Preço' },
            montar: r => ({ 'Código': r.cod, 'Descrição': r.desc, 'Unid. Med.': r.unid, 'Preço': r.preco })
        }
    };

    const coluna = (linha, nomes) =>
        Object.keys(linha).find(k => nomes.some(n => k.trim().toLowerCase() === n.toLowerCase()));

    const codigoDe = (tipo, item) => String(item[TIPOS[tipo].campos.cod]);

    // Devolve { itens, resumo, erros, avisos }. Com qualquer erro, a base nao deve ser usada.
    // Os codigos de `jaNoApp` entram sempre que a planilha os tiver, mesmo que a
    // descricao tenha mudado e eles nao passem mais pelos criterios.
    function recortar(tipo, texto, jaNoApp = new Set()) {
        const { nome, colunas, ehSiis, noEscopo, classeCerta, montar } = TIPOS[tipo];
        const resumo = { lidos: 0, siis: 0, duplicatas: 0, foraDoEscopo: 0, outrasClasses: 0, aproveitados: 0 };
        const erros = [], avisos = [], itens = [];
        const resultado = { itens, resumo, erros, avisos };

        let linhas;
        try {
            linhas = lerLinhas(texto);
        } catch {
            erros.push(`O arquivo de ${nome} está incompleto ou corrompido.`);
            return resultado;
        }
        if (linhas.length === 0) {
            erros.push(`O arquivo de ${nome} está vazio.`);
            return resultado;
        }

        const chaves = {};
        for (const [campo, nomes] of Object.entries(colunas)) {
            chaves[campo] = coluna(linhas[0], nomes);
            if (!chaves[campo]) erros.push(`Falta a coluna "${nomes[0]}". Confira se é a planilha de ${nome}, salva como CSV separado por ponto e vírgula.`);
        }
        if (erros.length > 0) return resultado;
        chaves.data = coluna(linhas[0], ['Data i0']);

        const vistos = new Map();
        for (const original of linhas) {
            const linha = Object.fromEntries(Object.entries(chaves).map(([campo, k]) => [campo, String(original[k] ?? '').trim()]));
            if (ehSiis(linha)) { resumo.siis++; continue; }
            resumo.lidos++;

            const assinatura = [linha.desc, linha.unid, linha.preco].join('|');
            if (vistos.has(linha.cod)) {
                resumo.duplicatas++;
                if (vistos.get(linha.cod) !== assinatura) {
                    avisos.push(`Código ${linha.cod} aparece mais de uma vez com dados diferentes. Ficou o primeiro.`);
                }
                continue;
            }
            vistos.set(linha.cod, assinatura);

            const preco = precoBr(linha.preco);
            if (preco === null) { erros.push(`Código ${linha.cod}: preço inválido (${linha.preco}).`); continue; }
            const registro = { ...linha, preco };
            if (!jaNoApp.has(linha.cod)) {
                if (!noEscopo(registro)) { resumo.foraDoEscopo++; continue; }
                if (!classeCerta(registro)) { resumo.outrasClasses++; continue; }
            }

            if (tipo === 'servicos' && !/^\d+$/.test(linha.cod)) erros.push(`Código ${linha.cod}: deveria ter só números.`);
            if (!linha.desc) erros.push(`Código ${linha.cod}: sem descrição.`);
            if (!linha.unid) erros.push(`Código ${linha.cod}: sem unidade.`);
            if (valorDe(preco) <= 0) erros.push(`Código ${linha.cod}: preço vazio ou zerado.`);
            itens.push(montar(registro));
        }

        resumo.aproveitados = itens.length;
        if (itens.length === 0 && erros.length === 0) {
            erros.push(`Nenhum item de ${nome} usado nos laudos. Confira se os dois arquivos não estão trocados.`);
        }
        return resultado;
    }

    // O que muda da base atual para os itens recortados da planilha nova.
    function comparar(tipo, atuais, itens) {
        const { campos } = TIPOS[tipo];
        const antes = new Map(atuais.map(item => [codigoDe(tipo, item), item]));
        const depois = new Set(itens.map(item => codigoDe(tipo, item)));
        const saem = [...antes].filter(([cod]) => !depois.has(cod)).map(([cod, item]) => ({ cod, desc: item[campos.desc] }));
        const continuam = itens.filter(item => antes.has(codigoDe(tipo, item)));

        // Mesma descricao em codigo novo: o SPO provavelmente so trocou o codigo.
        const sairam = new Map(saem.map(({ cod, desc }) => [norm(desc), cod]));
        const novos = itens.filter(item => !antes.has(codigoDe(tipo, item))).map(item => ({
            cod: codigoDe(tipo, item), desc: item[campos.desc], unid: item[campos.unid], preco: item[campos.preco],
            substitui: sairam.get(norm(item[campos.desc])) ?? null
        }));

        return {
            continuam: continuam.length,
            precoMudou: continuam.filter(item => item[campos.preco] !== antes.get(codigoDe(tipo, item))[campos.preco]).length,
            novos,
            saem
        };
    }

    const referenciaValida = texto => new RegExp(`^(${MESES.join('|')})/20\\d{2}$`).test(texto);

    // "set/26" em todos os servicos vira "set/2026". Datas misturadas ou em outro formato: vazio.
    function referenciaDe(servicos) {
        const datas = new Set(servicos.map(s => String(s['DATA I0']).trim().toLowerCase()));
        const candidata = datas.size === 1 ? [...datas][0].replace(/\/(\d{2})$/, '/20$1') : '';
        return referenciaValida(candidata) ? candidata : '';
    }

    raiz.SabespRecorte = Object.freeze({
        decodificar,
        servicos: (texto, jaNoApp) => recortar('servicos', texto, jaNoApp),
        materiais: (texto, jaNoApp) => recortar('materiais', texto, jaNoApp),
        comparar,
        codigoDe,
        referenciaDe,
        referenciaValida
    });
})(globalThis);
