const modelContact = require('../models/contact.model');

class ContactService {
    async create(userId, fullName, email, phone, message, type) {
        const contact = await modelContact.create({ userId, fullName, email, phone, message, type });
        return contact;
    }

    async getAll() {
        const contacts = await modelContact.findAll();
        return contacts;
    }

    async updateStatus(id, status) {
        const contact = await modelContact.update({ status }, { where: { id } });
        return contact;
    }
}

module.exports = new ContactService();
