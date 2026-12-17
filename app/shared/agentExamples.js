// These examples are optional. Use only the owner's reviewed list for a build.
export const examples={
  dental:'Dental cleanings, checkups and whitening', salon:'Haircuts, hair color and blowouts',
  law:'Legal consultations and case intake', hvac:'Heating repair, AC service and maintenance',
  medspa:'Facials and skin consultations', restaurant:'Dinner reservations and group dining',
  vet:'Pet wellness exams and vaccinations', business:'Consultations and product demos'
};
export const sampleServices=id=>examples[id].split(/, | and /);
