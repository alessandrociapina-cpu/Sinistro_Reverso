// Cofre das bases de precos: cifra e abre com senha, so com o que o navegador ja traz.
(function (raiz) {
    const ITERACOES = 600000;
    const MIN_SENHA = 16;
    const BANCO = 'sinistro-reverso-cofre';

    // Celular poe maiuscula sozinho e as pessoas digitam com ou sem hifen.
    const normalizar = senha => String(senha).normalize('NFKC').toLowerCase().replace(/[\s-]+/g, '');

    // Em pedacos: passar o arquivo inteiro de uma vez estoura a pilha.
    function paraBase64(bytes) {
        let texto = '';
        for (let i = 0; i < bytes.length; i += 8192) texto += String.fromCharCode(...bytes.subarray(i, i + 8192));
        return btoa(texto);
    }
    const deBase64 = texto => Uint8Array.from(atob(texto), c => c.charCodeAt(0));

    async function passar(bytes, transformacao) {
        const fluxo = new Blob([bytes]).stream().pipeThrough(transformacao);
        return new Uint8Array(await new Response(fluxo).arrayBuffer());
    }

    // Nao extraivel: da para guardar no aparelho sem guardar a senha escrita.
    const chaveDaSenha = senha => crypto.subtle.importKey(
        'raw', new TextEncoder().encode(normalizar(senha)), 'PBKDF2', false, ['deriveKey']);

    const derivar = (chave, sal, iteracoes, uso) => crypto.subtle.deriveKey(
        { name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteracoes },
        chave, { name: 'AES-GCM', length: 256 }, false, [uso]);

    // O cabecalho publico entra na autenticacao: mexer nele faz a abertura falhar.
    const autenticado = c => new TextEncoder().encode(
        JSON.stringify([c.formato, c.referencia, c.servicos, c.materiais, c.iteracoes]));

    async function cifrar(bases, referencia, senha) {
        if (normalizar(senha).length < MIN_SENHA) throw new Error('senha-curta');
        const sal = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const cofre = { formato: 1, referencia, servicos: bases.servicos.length,
            materiais: bases.materiais.length, iteracoes: ITERACOES };
        const claro = await passar(new TextEncoder().encode(JSON.stringify(bases)), new CompressionStream('gzip'));
        const chave = await derivar(await chaveDaSenha(senha), sal, ITERACOES, 'encrypt');
        const dados = await crypto.subtle.encrypt(
            { name: 'AES-GCM', iv, additionalData: autenticado(cofre) }, chave, claro);
        return { ...cofre, sal: paraBase64(sal), iv: paraBase64(iv), dados: paraBase64(new Uint8Array(dados)) };
    }

    // Senha errada e arquivo adulterado falham do mesmo jeito: decrypt rejeita com OperationError.
    async function abrir(cofre, chaveSenha) {
        const chave = await derivar(chaveSenha, deBase64(cofre.sal), cofre.iteracoes, 'decrypt');
        const claro = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: deBase64(cofre.iv), additionalData: autenticado(cofre) },
            chave, deBase64(cofre.dados));
        return JSON.parse(new TextDecoder().decode(await passar(new Uint8Array(claro), new DecompressionStream('gzip'))));
    }

    function noBanco(modo, acao) {
        return new Promise((ok, erro) => {
            const pedido = indexedDB.open(BANCO, 1);
            pedido.onupgradeneeded = () => pedido.result.createObjectStore('chaves');
            pedido.onerror = () => erro(pedido.error);
            pedido.onsuccess = () => {
                const db = pedido.result;
                const transacao = db.transaction('chaves', modo);
                const r = acao(transacao.objectStore('chaves'));
                transacao.oncomplete = () => { db.close(); ok(r.result); };
                transacao.onabort = () => { db.close(); erro(transacao.error); };
            };
        });
    }
    const lembrar = chave => noBanco('readwrite', loja => loja.put(chave, 'senha'));
    const lembrada = () => noBanco('readonly', loja => loja.get('senha'));
    const esquecer = () => noBanco('readwrite', loja => loja.delete('senha'));

    // 16 letras de um alfabeto de 32 sem 0/o/1/l: 80 bits, boa contra tentativa em massa.
    function gerarSenha() {
        const letras = 'abcdefghijkmnpqrstuvwxyz23456789';
        const sorteio = crypto.getRandomValues(new Uint8Array(16));
        return Array.from(sorteio, n => letras[n % 32]).join('').replace(/(.{4})(?=.)/g, '$1-');
    }

    raiz.SabespCofre = Object.freeze({ cifrar, abrir, chaveDaSenha, lembrar, lembrada, esquecer, gerarSenha, MIN_SENHA });
})(globalThis);
