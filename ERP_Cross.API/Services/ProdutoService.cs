#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class ProdutoService
{
    private readonly ProdutoRepository _repository;
    public ProdutoService(ProdutoRepository repository) { _repository = repository; }

    public async Task<IEnumerable<Produto>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<Produto?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);

    public async Task<Produto> CreateAsync(CreateProdutoDto dto)
    {
        var codigoBarras = dto.CodigoBarras?.Trim();
        if (!string.IsNullOrEmpty(codigoBarras) && await _repository.CodigoBarrasExistsAsync(codigoBarras))
            throw new InvalidOperationException($"Já existe um produto cadastrado com o código de barras '{codigoBarras}'.");

        var p = new Produto
        {
            NomeProduto = dto.NomeProduto, Referencia = dto.Referencia, UnidadeId = dto.UnidadeId, MarcaId = dto.MarcaId,
            CategoriaId = dto.CategoriaId, Descricao = dto.Descricao, CodigoBarras = codigoBarras,
            CustoCompra = 0,
            PrecoVenda = dto.PrecoVenda,
            LucroPercentual = dto.LucroPercentual,
            Estoque = 0, EstoqueMinimo = 0, Ativo = dto.Ativo
        };
        Validar(p);
        p.Id = await _repository.InsertAsync(p);
        return p;
    }

    public async Task<bool> UpdateAsync(int id, UpdateProdutoDto dto)
    {
        var p = await _repository.GetByIdAsync(id);
        if (p == null) return false;

        if (!dto.Ativo)
            await ValidarExclusaoAsync(id);

        var codigoBarras = dto.CodigoBarras?.Trim();
        if (!string.IsNullOrEmpty(codigoBarras) && await _repository.CodigoBarrasExistsAsync(codigoBarras, excludeId: id))
            throw new InvalidOperationException($"Já existe outro produto cadastrado com o código de barras '{codigoBarras}'.");

        p.NomeProduto = dto.NomeProduto; p.Referencia = dto.Referencia; p.UnidadeId = dto.UnidadeId; p.MarcaId = dto.MarcaId;
        p.CategoriaId = dto.CategoriaId; p.Descricao = dto.Descricao; p.CodigoBarras = codigoBarras;
        p.LucroPercentual = dto.LucroPercentual;
        p.PrecoVenda = dto.PrecoVenda;
        p.Ativo = dto.Ativo;

        Validar(p);
        return await _repository.UpdateAsync(p);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await ValidarExclusaoAsync(id);
        return await _repository.DeleteAsync(id);
    }

    private async Task ValidarExclusaoAsync(int id)
    {
        if (await _repository.PossuiVinculosAtivosAsync(id))
            throw new InvalidOperationException("Não é possível excluir ou inativar este produto: existem vínculos ativos. Exclua ou desvincule esses vínculos primeiro.");
    }

    private static void Validar(Produto produto)
    {
        if (string.IsNullOrWhiteSpace(produto.NomeProduto) || string.IsNullOrWhiteSpace(produto.CodigoBarras))
            throw new ArgumentException("Nome e código de barras são obrigatórios.");
        if (produto.UnidadeId is null or <= 0 || produto.MarcaId is null or <= 0 || produto.CategoriaId is null or <= 0)
            throw new ArgumentException("Unidade, marca e categoria são obrigatórias.");
        if (produto.PrecoVenda <= 0)
            throw new ArgumentException("Preço de venda deve ser maior que zero.");
    }
}

