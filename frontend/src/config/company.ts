export const COMPANY = {
  name: 'ReadyNestCorp',
  tagline: 'Apps and software, jobs, internships, and e-commerce.',
  founder: {
    name: 'Saurabh Kumar Upadhyay',
    title: 'Founder & CEO',
  },
  contact: {
    email: 'info@readynest.in',
    address: '7th Floor, Office No. 729, Chandigarh City Centre, VIP Road, Zirakpur, Punjab',
  },
  links: {
    internship: 'https://internship.readynest.in',
    learn: 'https://learn.readynest.in',
    linkedin: 'https://www.linkedin.com/company/readynest',
    instagram: 'https://www.instagram.com/readynest.corp',
  },
  workAreas: [
    {
      id: 'software-development',
      title: 'Software Development',
      description: 'Building applications and software systems for organizations and digital workflows.',
    },
    {
      id: 'internships',
      title: 'Internships',
      description: 'Structured internship opportunities hosted on our dedicated internship portal.',
    },
    {
      id: 'training-courses',
      title: 'Training Courses',
      description: 'Courses covering Full Stack, Data Analytics, and Cloud & DevOps.',
    },
    {
      id: 'ecommerce',
      title: 'E-Commerce',
      description: 'E-commerce initiatives and digital commerce operations.',
    },
  ],
  services: [
    {
      id: 'software-dev',
      title: 'Software Development',
      summary: 'Design and development of web applications, APIs, and enterprise software.',
      details:
        'ReadyNestCorp builds applications and software systems focused on clean architecture and dependable operation.',
      linkLabel: 'Get in touch',
      internalTo: '/contact',
    },
    {
      id: 'internships',
      title: 'Internships',
      summary: 'Hands-on internship programs for aspiring engineers and analysts.',
      details:
        'Explore available internship tracks and apply directly through the ReadyNestCorp internship portal.',
      linkLabel: 'Visit internship.readynest.in',
      externalUrl: 'https://internship.readynest.in',
    },
    {
      id: 'training-courses',
      title: 'Training Courses',
      summary: 'Courses covering Full Stack, Data Analytics, and Cloud & DevOps.',
      details:
        'Browse course outlines across Full Stack development, Data Analytics, and Cloud & DevOps on our learning platform.',
      linkLabel: 'Visit learn.readynest.in',
      externalUrl: 'https://learn.readynest.in',
    },
    {
      id: 'ecommerce',
      title: 'E-Commerce',
      summary: 'Digital storefront and e-commerce solutions.',
      details:
        'ReadyNestCorp operates e-commerce workflows and welcomes business enquiries through our contact page.',
      linkLabel: 'Contact us',
      internalTo: '/contact',
    },
  ],
} as const;

