export const ComponentType = {
  EARNING: "EARNING",
  DEDUCTION: "DEDUCTION",
  BENEFIT: "BENEFIT",
  REIMBURSEMENT: "REIMBURSEMENT",
} as const;

export type ComponentType = (typeof ComponentType)[keyof typeof ComponentType];

export const CalculationType = {
  FLAT_AMOUNT: "FLAT_AMOUNT",
  PERCENTAGE: "PERCENTAGE",
  FORMULA: "FORMULA",
} as const;

export type CalculationType =
  (typeof CalculationType)[keyof typeof CalculationType];

export const ProrationBasis = {
  CALENDAR_DAYS: "CALENDAR_DAYS",
  THIRTY_DAYS: "30_DAYS",
  ACTUAL_DAYS: "ACTUAL_DAYS",
  NONE: "NONE",
} as const;

export type ProrationBasis =
  (typeof ProrationBasis)[keyof typeof ProrationBasis];

export const StatutoryInclusionType = {
  ALWAYS_CONSIDER: "ALWAYS_CONSIDER",
  CAPPED_AT_LIMIT: "CAPPED_AT_LIMIT",
  OPTIONAL: "OPTIONAL",
  NEVER: "NEVER",
} as const;

export type StatutoryInclusionType =
  (typeof StatutoryInclusionType)[keyof typeof StatutoryInclusionType];

export const BeneficiaryType = {
  GOVERNMENT_AGENCY: "GOVERNMENT_AGENCY",
  COMPANY_ACCOUNT: "COMPANY_ACCOUNT",
  THIRD_PARTY_VENDOR: "THIRD_PARTY_VENDOR",
} as const;

export type BeneficiaryType =
  (typeof BeneficiaryType)[keyof typeof BeneficiaryType];

export const PaymentMode = {
  WITH_SALARY: "WITH_SALARY",
  SEPARATE_TRANSFER: "SEPARATE_TRANSFER",
  PETTY_CASH: "PETTY_CASH",
} as const;

export type PaymentMode = (typeof PaymentMode)[keyof typeof PaymentMode];

export interface BaseComponentDto {
  id: string;
  internalCode: string;
  displayName: string;
  officialNameLocalLang?: string;
  type: ComponentType;

  // Audit
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

// interfaces/earning.ts

export interface EarningComponentDto extends BaseComponentDto {
  classification: {
    earningType: "FIXED" | "VARIABLE" | "BONUS" | "OVERTIME";
    isFbpComponent: boolean;
    isOptIn: boolean;
    isUserConfigurable: boolean;
  };

  financialContext: {
    isIncludedInCtc: boolean;
    isIncludedInGrossPay: boolean;
    isTaxable: boolean;
    currency: string;
  };

  calculationRules: {
    valueType: CalculationType;
    inputValue: number;
    inputValueFormatted: string;

    basisOfCalculation?: {
      dependencyTarget: string;
      formulaExpression?: string;
    };

    prorationConfig: {
      isProRata: boolean;
      prorationBasis: ProrationBasis;
    };

    limits: {
      hasMaxLimit: boolean;
      maxLimitAmount?: number;
    };
  };

  statutoryCompliance: {
    socialSecurity: {
      isIncluded: boolean;
      inclusionType: StatutoryInclusionType;
      inclusionLimit?: number;
    };
    gratuityEosb: {
      isIncluded: boolean;
      inclusionType: "FULL_VALUE" | "PARTIAL_VALUE";
    };
  };
}

export interface DeductionComponentDto extends BaseComponentDto {
  classification: {
    deductionType: "STATUTORY" | "LOAN_REPAYMENT" | "DISCIPLINARY" | "TAX";
    isRecurring: boolean;
    allowsNegativeValues: boolean;
  };

  financialContext: {
    isPreTax: boolean;
    impactsNetPay: boolean;
  };

  calculationRules: {
    valueType: CalculationType;
    inputValue: number;

    basisOfCalculation: {
      dependencyTargets: string[];
      formulaExpression?: string;
    };

    limits: {
      hasStatutoryCap: boolean;
      statutoryCapAmount?: number;
    };
  };

  remittanceConfig: {
    beneficiaryType: BeneficiaryType;
    beneficiaryName: string;
    accountReference?: string;
    remittanceFrequency: "MONTHLY" | "QUARTERLY";
  };
}

// interfaces/benefit.interface.ts

export interface BenefitComponentDto extends BaseComponentDto {
  classification: {
    benefitCategory: "INSURANCE" | "ASSET" | "ACCOMMODATION" | "STOCK";
    isMonetaryPayout: boolean;
  };

  financialContext: {
    isIncludedInCtc: boolean;
    isIncludedInGrossPay: boolean;
  };

  calculationRules: {
    annualCostToCompany: number;
    monthlyAmortization: number;

    frequencyConfig: {
      renewalDate?: Date | string;
    };
  };

  providerDetails: {
    providerName: string;
    policyNumber?: string;
    coverageTier?: string;
  };
}

// interfaces/reimbursement.ts

export interface ReimbursementComponentDto extends BaseComponentDto {
  classification: {
    reimbursementType: "FIXED_MONTHLY" | "VARIABLE_CLAIM";
    requiresSubmission: boolean;
    allowFutureDating: boolean;
  };

  financialContext: {
    paymentMode: PaymentMode;
    isTaxable: boolean;
  };

  limits: {
    hasMaxLimit: boolean;
    maxLimitAmount: number;
    limitPeriod: "MONTHLY" | "YEARLY" | "PER_TRIP";
    canExceedWithApproval: boolean;
  };

  workflowRules: {
    requiresProofAttachment: boolean;
    proofMandatoryThreshold: number;
    approvalChainId: string;
    autoApproveLimit?: number;
  };
}

// interfaces/salary-structure.ts

export type SalaryComponentDto =
  | EarningComponentDto
  | DeductionComponentDto
  | BenefitComponentDto
  | ReimbursementComponentDto;

export interface SalaryStructureDto {
  structureId: string;
  structureName: string;
  description?: string;

  components: {
    earnings: EarningComponentDto[];
    deductions: DeductionComponentDto[];
    benefits: BenefitComponentDto[];
    reimbursements: ReimbursementComponentDto[];
  };

  totals: {
    totalCtc: number;
    totalGross: number;
    totalDeductions: number;
    netPay: number;
    totalBenefitsValue: number;
  };
}
