// Configurações Globais
let todosProdutos = [];
let produtosFiltrados = [];
let carrinho = []; // Armazena os itens selecionados [{produto, quantidade}]
let paginaAtual = 1;
const itensPorPagina = 50;
let produtoSelecionadoAtual = null; // Guarda o produto ativo no modal

// Número do WhatsApp da sua empresa (DDD + Número, apenas números)
const WHATSAPP_EMPRESA = "01184028922";

// Elementos do DOM
const productsBody = document.getElementById("products-body");
const searchInput = document.getElementById("search-input");
const searchCount = document.getElementById("search-count");
const btnPrev = document.getElementById("prev-page");
const btnNext = document.getElementById("next-page");
const pageInfo = document.getElementById("page-info");
const modalProduto = document.getElementById("product-modal");
const modalCarrinho = document.getElementById("cart-modal");

// Elementos do Carrinho
const btnCarrinhoFlutuante = document.getElementById("btn-carrinho-flutuante");
const carrinhoContador = document.getElementById("carrinho-contador");
const cartItemsContainer = document.getElementById("cart-items-container");
const cartTotalValor = document.getElementById("cart-total-valor");
const inputQtd = document.getElementById("input-qtd");

// Inicialização
document.addEventListener("DOMContentLoaded", () => {
  fetch("produtos.json")
    .then((res) => {
      if (!res.ok) throw new Error("Erro ao carregar o arquivo JSON");
      return res.json();
    })
    .then((data) => {
      todosProdutos = data;
      produtosFiltrados = [...todosProdutos];
      atualizarTela();
    })
    .catch((err) => {
      searchCount.innerHTML = `<span style="color: #e74c3c; font-weight: bold;">Erro ao carregar o catálogo de produtos.</span>`;
      console.error(err);
    });

  configurarEventosCompra();
});

// Controla a paginação e renderização conjunta
function atualizarTela() {
  const totalItens = produtosFiltrados.length;
  const totalPaginas = Math.ceil(totalItens / itensPorPagina) || 1;

  if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;
  if (paginaAtual < 1) paginaAtual = 1;

  searchCount.textContent = `${totalItens} produto(s) encontrado(s)`;

  const inicio = (paginaAtual - 1) * itensPorPagina;
  const fim = inicio + itensPorPagina;
  const listaPaginada = produtosFiltrados.slice(inicio, fim);

  renderizarTabela(listaPaginada);

  pageInfo.textContent = `Página ${paginaAtual} de ${totalPaginas}`;
  btnPrev.disabled = paginaAtual === 1;
  btnNext.disabled = paginaAtual === totalPaginas;
}

function renderizarTabela(lista) {
  productsBody.innerHTML = "";
  if (lista.length === 0) {
    productsBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#777; padding: 30px;">Nenhum produto corresponde à busca.</td></tr>`;
    return;
  }

  const fragmento = document.createDocumentFragment();
  lista.forEach((prod) => {
    const tr = document.createElement("tr");
    const precoFinal =
      prod.prod_vrpromocao > 0 ? prod.prod_vrpromocao : prod.prod_vrunit;
    const precoFormatado = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(precoFinal);
    const badgePromo =
      prod.prod_vrpromocao > 0
        ? ' <span class="badge-promo">Oferta</span>'
        : "";

    tr.innerHTML = `
            <td><code>${prod.prod_cod}</code></td>
            <td>${prod.prod_descricao}${badgePromo}</td>
            <td>${prod.prod_marca || "PADRÃO"}</td>
            <td><strong>${precoFormatado}</strong> <small style="color:#777">${prod.prod_unidade || "UN"}</small></td>
        `;
    tr.addEventListener("click", () => abrirModalProduto(prod));
    fragmento.appendChild(tr);
  });
  productsBody.appendChild(fragmento);
}

// Busca com Debounce
let timeoutBusca = null;
searchInput.addEventListener("input", (e) => {
  clearTimeout(timeoutBusca);
  timeoutBusca = setTimeout(() => {
    const termo = e.target.value.toLowerCase().trim();
    produtosFiltrados = todosProdutos.filter((prod) => {
      return (
        String(prod.prod_cod || "")
          .toLowerCase()
          .includes(termo) ||
        String(prod.prod_descricao || "")
          .toLowerCase()
          .includes(termo) ||
        String(prod.prod_marca || "")
          .toLowerCase()
          .includes(termo) ||
        String(prod.prod_codigobarras || "")
          .toLowerCase()
          .includes(termo)
      );
    });
    paginaAtual = 1;
    atualizarTela();
  }, 250);
});

// Eventos de paginação
btnPrev.addEventListener("click", () => {
  paginaAtual--;
  atualizarTela();
  window.scrollTo(0, 0);
});
btnNext.addEventListener("click", () => {
  paginaAtual++;
  atualizarTela();
  window.scrollTo(0, 0);
});

// Gerenciamento dos Modais
function abrirModalProduto(prod) {
  produtoSelecionadoAtual = prod;
  inputQtd.value = 1; // Reseta seletor de quantidade

  document.getElementById("modal-title").textContent = prod.prod_descricao;
  const formatarMoeda = (valor) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(valor);

  let blocoPreco = `<div class="detail-entry"><strong>Preço:</strong> ${formatarMoeda(prod.prod_vrunit)}</div>`;
  if (prod.prod_vrpromocao > 0) {
    blocoPreco = `
            <div class="detail-entry"><strong>Preço Regular:</strong> <span style="text-decoration: line-through; color: #999;">${formatarMoeda(prod.prod_vrunit)}</span></div>
            <div class="detail-entry"><strong>Preço Promocional:</strong> <span style="color: var(--accent-color); font-weight: bold;">${formatarMoeda(prod.prod_vrpromocao)}</span></div>
        `;
  }

  document.getElementById("modal-details").innerHTML = `
        <div class="detail-entry"><strong>Código Interno:</strong> ${prod.prod_cod}</div>
        <div class="detail-entry"><strong>Código de Barras:</strong> ${prod.prod_codigobarras || "Não possui"}</div>
        <div class="detail-entry"><strong>Marca/Linha:</strong> ${prod.prod_marca || "PADRÃO"}</div>
        <div class="detail-entry"><strong>Fabricante:</strong> ${prod.prod_fabricante || "Não Informado"}</div>
        <div class="detail-entry"><strong>Unidade:</strong> ${prod.prod_unidade || "UN"} ${prod.prod_embalagem ? `(${prod.prod_embalagem})` : ""}</div>
        ${blocoPreco}
        <div class="detail-entry"><strong>Informações:</strong><br><p style="color:#555; margin-top:5px;">${prod.prod_obs && prod.prod_obs !== "NÃO INFORMADA" ? prod.prod_obs : "Sem observações adicionais."}</p></div>
    `;
  modalProduto.style.display = "block";
}

function fecharModal(id) {
  document.getElementById(id).style.display = "none";
}

window.addEventListener("click", (e) => {
  if (e.target === modalProduto) fecharModal("product-modal");
  if (e.target === modalCarrinho) fecharModal("cart-modal");
});

// ==========================================================================
// SISTEMA DO CARRINHO & INTEGRAÇÃO WHATSAPP
// ==========================================================================
function configurarEventosCompra() {
  // Botões de Mais e Menos quantidade no Modal
  document
    .getElementById("btn-mais")
    .addEventListener(
      "click",
      () => (inputQtd.value = parseInt(inputQtd.value) + 1),
    );
  document.getElementById("btn-menos").addEventListener("click", () => {
    if (parseInt(inputQtd.value) > 1)
      inputQtd.value = parseInt(inputQtd.value) - 1;
  });

  // Ação de adicionar ao carrinho
  document.getElementById("btn-add-carrinho").addEventListener("click", () => {
    const qtd = parseInt(inputQtd.value);
    if (qtd <= 0 || isNaN(qtd)) return;

    // Verifica se o item já existe no carrinho para somar a quantidade
    const itemExistente = carrinho.find(
      (item) => item.produto.prod_cod === produtoSelecionadoAtual.prod_cod,
    );
    if (itemExistente) {
      itemExistente.quantidade += qtd;
    } else {
      carrinho.push({ produto: produtoSelecionadoAtual, quantidade: qtd });
    }

    atualizarContadorCarrinho();
    fecharModal("product-modal");
  });

  // Abrir o carrinho flutuante
  btnCarrinhoFlutuante.addEventListener("click", abrirCarrinho);

  // Enviar pedido para o WhatsApp
  document
    .getElementById("btn-enviar-whatsapp")
    .addEventListener("click", enviarPedidoWhatsapp);
}

function atualizarContadorCarrinho() {
  const totalItens = carrinho.reduce((soma, item) => soma + item.quantidade, 0);
  carrinhoContador.textContent = totalItens;
  btnCarrinhoFlutuante.style.display = totalItens > 0 ? "flex" : "none";
}

function abrirCarrinho() {
  cartItemsContainer.innerHTML = "";
  let precoTotalGeral = 0;
  const formatarMoeda = (valor) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(valor);

  carrinho.forEach((item, index) => {
    const precoUnitario =
      item.produto.prod_vrpromocao > 0
        ? item.produto.prod_vrpromocao
        : item.produto.prod_vrunit;
    const subtotal = precoUnitario * item.quantidade;
    precoTotalGeral += subtotal;

    const itemDiv = document.createElement("div");
    itemDiv.className = "carrinho-item-linha";
    itemDiv.innerHTML = `
            <div>
                <strong>${item.produto.prod_descricao}</strong><br>
                <small>${item.quantidade}x ${formatarMoeda(precoUnitario)}</small>
            </div>
            <div style="text-align: right;">
                <span>${formatarMoeda(subtotal)}</span><br>
                <span class="remover-item-link" onclick="removerItemCarrinho(${index})">Remover</span>
            </div>
        `;
    cartItemsContainer.appendChild(itemDiv);
  });

  cartTotalValor.textContent = formatarMoeda(precoTotalGeral);
  modalCarrinho.style.display = "block";
}

function removerItemCarrinho(index) {
  carrinho.splice(index, 1);
  atualizarContadorCarrinho();
  if (carrinho.length === 0) {
    fecharModal("cart-modal");
  } else {
    abrirCarrinho();
  }
}

function enviarPedidoWhatsapp() {
  const nomeCliente = document.getElementById("cliente-nome").value.trim();
  const enderecoCliente = document
    .getElementById("cliente-endereco")
    .value.trim();

  if (!nomeCliente) {
    alert("Por favor, informe seu nome para finalizar o pedido.");
    return;
  }

  const formatarMoeda = (valor) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(valor);

  // Montagem do Texto da Mensagem
  let texto = `*NOVO PEDIDO DE PRODUTOS*\n`;
  texto += `------------------------------------\n`;
  texto += `*Cliente:* ${nomeCliente}\n`;
  if (enderecoCliente) texto += `*Entrega:* ${enderecoCliente}\n`;
  texto += `------------------------------------\n\n`;
  texto += `*ITENS DO PEDIDO:*\n`;

  let totalGeral = 0;
  carrinho.forEach((item) => {
    const precoUnitario =
      item.produto.prod_vrpromocao > 0
        ? item.produto.prod_vrpromocao
        : item.produto.prod_vrunit;
    const subtotal = precoUnitario * item.quantidade;
    totalGeral += subtotal;

    texto += `• ${item.quantidade}x _${item.produto.prod_descricao}_\n`;
    texto += `   Cód: ${item.produto.prod_cod} | Unit: ${formatarMoeda(precoUnitario)} | Sub: ${formatarMoeda(subtotal)}\n\n`;
  });

  texto += `------------------------------------\n`;
  texto += `*Valor Total:* ${formatarMoeda(totalGeral)}`;

  // Codifica o texto para URL do WhatsApp
  const textoCodificado = encodeURIComponent(texto);
  const urlFinal = `https://api.whatsapp.com/send?phone=${WHATSAPP_EMPRESA}&text=${textoCodificado}`;

  // Limpa o carrinho após fechar o pedido
  carrinho = [];
  atualizarContadorCarrinho();
  fecharModal("cart-modal");

  // Abre a janela do WhatsApp do cliente
  window.open(urlFinal, "_blank");
}
