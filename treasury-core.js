/* Cálculos puros de reconciliação da tesouraria. */
(function attachVendaMaisTreasury(root) {
  'use strict';
  const roundMoney = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  function calculateBankReconciliation(expectedValue, statementValue) {
    const expected = Number(expectedValue), statement = Number(statementValue);
    if (!Number.isFinite(expected) || expected < 0 || !Number.isFinite(statement) || statement < 0) {
      throw new RangeError('Os saldos bancários devem ser números válidos e não negativos.');
    }
    const difference = roundMoney(statement - expected);
    return {
      expected: roundMoney(expected),
      statement: roundMoney(statement),
      difference,
      status: difference === 0 ? 'Conferido' : difference > 0 ? 'Banco acima do sistema' : 'Banco abaixo do sistema'
    };
  }
  root.VendaMaisTreasury = Object.freeze({ roundMoney, calculateBankReconciliation });
})(typeof window !== 'undefined' ? window : globalThis);
