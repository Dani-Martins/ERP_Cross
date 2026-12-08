using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

internal static class DistribuicaoParcelas
{
    public static List<decimal> Calcular(decimal total, IReadOnlyList<CondicaoPagamentoRepository.ParcelaCondicaoPagamento> definicoes)
    {
        var valores = new List<decimal>();
        decimal acumulado = 0;
        for (var i = 0; i < definicoes.Count; i++)
        {
            var valor = i == definicoes.Count - 1
                ? total - acumulado
                : Math.Round(total * definicoes[i].Percentual / 100m, 2, MidpointRounding.AwayFromZero);
            if (valor <= 0)
                throw new ArgumentException("O saldo em aberto é insuficiente para a quantidade de parcelas da condição de pagamento.");
            valores.Add(valor);
            acumulado += valor;
        }
        return valores;
    }

    public static List<decimal> CalcularValoresNoPrazo(IEnumerable<(decimal Valor, decimal Desconto)> parcelas)
    {
        var valores = new List<decimal>();
        decimal totalExato = 0;
        decimal totalArredondado = 0;
        foreach (var (valor, desconto) in parcelas)
        {
            totalExato += valor * (1 - desconto / 100m);
            var novoTotal = Math.Round(totalExato, 2, MidpointRounding.AwayFromZero);
            valores.Add(novoTotal - totalArredondado);
            totalArredondado = novoTotal;
        }
        return valores;
    }
}
