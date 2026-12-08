#nullable enable
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Services;

internal static class ValidacaoPessoa
{
    public static string Digitos(string? valor) => new((valor ?? "").Where(c => c >= '0' && c <= '9').ToArray());

    public static bool DocumentoValido(string? valor, bool cpf)
    {
        var d = Digitos(valor);
        var tamanho = cpf ? 11 : 14;
        if (d.Length != tamanho || d.All(c => c == d[0])) return false;
        for (var n = tamanho - 2; n < tamanho; n++)
        {
            var soma = 0;
            for (var i = 0; i < n; i++)
            {
                var peso = cpf ? n + 1 - i : (n - i - 1) % 8 + 2;
                soma += (d[i] - '0') * peso;
            }
            var resto = soma % 11;
            var digito = resto < 2 ? 0 : 11 - resto;
            if (digito != d[n] - '0') return false;
        }
        return true;
    }

    public static bool PisValido(string? valor)
    {
        var d = Digitos(valor);
        if (d.Length != 11 || d.All(c => c == d[0])) return false;
        int[] pesos = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
        var soma = 0;
        for (var i = 0; i < pesos.Length; i++)
            soma += (d[i] - '0') * pesos[i];
        var resto = soma % 11;
        return (resto < 2 ? 0 : 11 - resto) == d[10] - '0';
    }

    public static void ValidarDocumento(ModeloPessoa pessoa, bool cpf, bool validarIe)
    {
        if (string.IsNullOrWhiteSpace(pessoa.Nome)) throw new ArgumentException("Nome é obrigatório.");
        if (!DocumentoValido(pessoa.CpfCnpj, cpf))
            throw new ArgumentException(cpf ? "CPF inválido." : "CNPJ inválido.");
        if (!string.IsNullOrWhiteSpace(pessoa.RgIe) && (cpf || validarIe))
        {
            var tamanho = Digitos(pessoa.RgIe).Length;
            if (cpf ? tamanho < 8 || tamanho > 9 : tamanho != 10)
                throw new ArgumentException(cpf ? "RG inválido." : "Inscrição Estadual inválida.");
        }
    }

    public static void ValidarContatoEndereco(ModeloPessoa pessoa)
    {
        if (string.IsNullOrWhiteSpace(pessoa.Celular) || string.IsNullOrWhiteSpace(pessoa.Email)
            || string.IsNullOrWhiteSpace(pessoa.Cep) || string.IsNullOrWhiteSpace(pessoa.Endereco)
            || string.IsNullOrWhiteSpace(pessoa.Numero) || string.IsNullOrWhiteSpace(pessoa.Bairro) || pessoa.IdCidade <= 0)
            throw new ArgumentException("Celular, e-mail, CEP, endereço, número, bairro e cidade são obrigatórios.");
    }
}
