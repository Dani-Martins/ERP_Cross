#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;
using System.Data;

namespace ERP_Cross.API.Services;

public class FormaPagamentoService
{
    private readonly FormaPagamentoRepository _repository;
    private readonly IDbConnection _db;

    public FormaPagamentoService(FormaPagamentoRepository repository, IDbConnection db)
    {
        _repository = repository;
        _db = db;
    }

    public async Task<IEnumerable<FormaPagamento>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<FormaPagamento?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);

    public async Task<FormaPagamento> CreateAsync(CreateFormaPagamentoDto dto)
    {
        var forma = new FormaPagamento { NomeFormaPagamento = dto.NomeFormaPagamento, AceitaParcela = dto.AceitaParcela, Ativo = dto.Ativo };
        forma.Id = await _repository.InsertAsync(forma);
        return forma;
    }

    public async Task<bool> UpdateAsync(int id, UpdateFormaPagamentoDto dto)
    {
        return await EmTransacaoAsync(async transaction =>
        {
            var forma = await _repository.GetByIdAsync(id, transaction, bloquear: true);
            if (forma == null) return false;
            if (!dto.Ativo && await _repository.PossuiVinculosAtivosAsync(id, transaction))
                throw new InvalidOperationException("Não é possível excluir ou inativar esta forma de pagamento: existem vínculos ativos. Exclua ou desvincule esses vínculos primeiro.");
            if (!dto.AceitaParcela && forma.AceitaParcela && await _repository.PossuiCondicoesParceladasAtivasAsync(id, transaction))
                throw new InvalidOperationException("Não é possível desativar o parcelamento: existem condições de pagamento parceladas ativas vinculadas.");
            forma.NomeFormaPagamento = dto.NomeFormaPagamento;
            forma.AceitaParcela = dto.AceitaParcela;
            forma.Ativo = dto.Ativo;
            return await _repository.UpdateAsync(forma, transaction);
        });
    }

    public async Task<bool> DeleteAsync(int id)
    {
        return await EmTransacaoAsync(async transaction =>
        {
            if (await _repository.GetByIdAsync(id, transaction, bloquear: true) == null) return false;
            if (await _repository.PossuiVinculosAtivosAsync(id, transaction))
                throw new InvalidOperationException("Não é possível excluir ou inativar esta forma de pagamento: existem vínculos ativos. Exclua ou desvincule esses vínculos primeiro.");
            return await _repository.DeleteAsync(id, transaction);
        });
    }

    private async Task<T> EmTransacaoAsync<T>(Func<IDbTransaction, Task<T>> operacao)
    {
        var abriu = _db.State == ConnectionState.Closed;
        if (abriu) _db.Open();
        try
        {
            using var transaction = _db.BeginTransaction();
            var resultado = await operacao(transaction);
            transaction.Commit();
            return resultado;
        }
        finally
        {
            if (abriu) _db.Close();
        }
    }
}

