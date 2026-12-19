const audioDirectory = '/showcase/mia-dental-v1/';

export const greeting = {
  text: 'Hi, this is Mia at Tony’s Dental. How can I help you today?',
  audio: audioDirectory + 'greeting.mp3',
};

export const whitening = {
  text: 'Absolutely. We offer whitening consultations. I have two sample openings on Monday.',
  audio: audioDirectory + 'whitening.mp3',
};

export const openings = [
  {
    label: 'Monday at 9:00 a.m.',
    confirmation: {
      text: 'You’re all set for Monday at nine in the morning. This is a sample appointment.',
      audio: audioDirectory + 'confirm-nine.mp3',
    },
  },
  {
    label: 'Monday at 10:30 a.m.',
    confirmation: {
      text: 'You’re all set for Monday at ten thirty in the morning. This is a sample appointment.',
      audio: audioDirectory + 'confirm-ten-thirty.mp3',
    },
  },
];
