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
        if (!string.IsNullOrWhiteSpace(dto.CodigoBarras) && await _repository.CodigoBarrasExistsAsync(dto.CodigoBarras))
            throw new ArgumentException($"Já existe um produto cadastrado com o código de barras '{dto.CodigoBarras}'.");

        var p = new Produto
        {
            NomeProduto = dto.NomeProduto, Referencia = dto.Referencia, UnidadeId = dto.UnidadeId, MarcaId = dto.MarcaId,
            CategoriaId = dto.CategoriaId, Descricao = dto.Descricao, CodigoBarras = dto.CodigoBarras,
            CustoCompra = 0,
            PrecoVenda = dto.PrecoVenda,
            LucroPercentual = dto.LucroPercentual,
            Estoque = 0, EstoqueMinimo = 0, Ativo = dto.Ativo
        };
        p.Id = await _repository.InsertAsync(p);
        return p;
    }

    public async Task<bool> UpdateAsync(int id, UpdateProdutoDto dto)
    {
        var p = await _repository.GetByIdAsync(id);
        if (p == null) return false;

        if (!dto.Ativo)
            await ValidarExclusaoAsync(id);

        if (!string.IsNullOrWhiteSpace(dto.CodigoBarras) && await _repository.CodigoBarrasExistsAsync(dto.CodigoBarras, excludeId: id))
            throw new ArgumentException($"Já existe outro produto cadastrado com o código de barras '{dto.CodigoBarras}'.");

        p.NomeProduto = dto.NomeProduto; p.Referencia = dto.Referencia; p.UnidadeId = dto.UnidadeId; p.MarcaId = dto.MarcaId;
        p.CategoriaId = dto.CategoriaId; p.Descricao = dto.Descricao; p.CodigoBarras = dto.CodigoBarras;
        p.LucroPercentual = dto.LucroPercentual;
        p.PrecoVenda = dto.PrecoVenda;
        p.Ativo = dto.Ativo;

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
            throw new InvalidOperationException("Não é possível excluir ou inativar este produto: existem itens ativos de compra ou venda vinculados.");
    }
}

